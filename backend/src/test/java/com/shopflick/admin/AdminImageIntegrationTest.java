package com.shopflick.admin;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import com.shopflick.media.ImageFormatTest;
import com.shopflick.media.ImageService;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** I1 (F8-AC4, F8-AC5): TC-IMG-01…05 and TC-IMG-10. */
class AdminImageIntegrationTest extends AdminTestSupport {

    private MvcTestResult upload(Admin admin, MockMultipartFile file) {
        return mvc.post().uri("/api/admin/images").multipart().file(file).with(xsrf()).cookie(admin.session())
                .exchange();
    }

    private static MockMultipartFile file(String name, String contentType, byte[] bytes) {
        return new MockMultipartFile("file", name, contentType, bytes);
    }

    @ParameterizedTest
    @CsvSource({"JPEG, image/jpeg", "PNG, image/png", "WEBP, image/webp"})
    void acceptsJpegPngAndWebp(String format, String contentType) throws Exception { // TC-IMG-01
        byte[] bytes = (byte[]) ImageFormatTest.class.getField(format).get(null);
        Admin admin = newAdmin();
        // The declared type and name are wrong on purpose: only the bytes count.
        MvcTestResult result = upload(admin, file("photo.bin", "application/octet-stream", bytes));
        assertThat(result).hasStatus(201).bodyJson()
                .hasPathSatisfying("$.contentType", v -> v.assertThat().isEqualTo(contentType))
                .hasPathSatisfying("$.sizeBytes", v -> v.assertThat().isEqualTo(bytes.length));
        String id = JsonPath.read(body(result), "$.id");
        assertThat(result.getResponse().getHeader(HttpHeaders.LOCATION)).isEqualTo("/api/images/" + id);
        assertThat(jdbc.queryForObject("SELECT uploaded_by FROM images WHERE id = CAST(? AS UUID)", Long.class, id))
                .isEqualTo(admin.id());
    }

    @Test
    void textNamedJpgIsRejected() { // TC-IMG-02
        byte[] text = "just some text, not a picture".getBytes(StandardCharsets.UTF_8);
        assertThat(upload(newAdmin(), file("cat.jpg", "image/jpeg", text))).hasStatus(415).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("UNSUPPORTED_MEDIA_TYPE"));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM images", Long.class)).isZero();
    }

    @Test
    void gifAndSvgAreRejected() { // TC-IMG-03
        Admin admin = newAdmin();
        byte[] gif = "GIF89a\u0001\u0000\u0001\u0000".getBytes(StandardCharsets.ISO_8859_1);
        byte[] svg = "<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>"
                .getBytes(StandardCharsets.UTF_8);
        assertThat(upload(admin, file("a.gif", "image/gif", gif))).hasStatus(415);
        assertThat(upload(admin, file("a.svg", "image/svg+xml", svg))).hasStatus(415);
    }

    @Test
    void overFiveMegabytesIs413() { // TC-IMG-04
        byte[] big = Arrays.copyOf(ImageFormatTest.PNG, (int) ImageService.MAX_BYTES + 1);
        assertThat(upload(newAdmin(), file("big.png", "image/png", big))).hasStatus(413)
                .hasContentType("application/problem+json").bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("FILE_TOO_LARGE"));
    }

    @Test
    void aMissingFileIs400() { // TC-IMG-05
        Admin admin = newAdmin();
        assertThat(mvc.post().uri("/api/admin/images").multipart().with(xsrf()).cookie(admin.session()))
                .hasStatus(400);
        assertThat(upload(admin, file("empty.png", "image/png", new byte[0]))).hasStatus(400);
    }

    @Test
    void uploadsAreServedWithTheirTypeAndNosniff() { // TC-IMG-10
        MvcTestResult result = upload(newAdmin(), file("x.jpg", "image/jpeg", ImageFormatTest.JPEG));
        String url = JsonPath.read(body(result), "$.url");
        assertThat(mvc.get().uri(url)).hasStatusOk().hasContentType("image/jpeg")
                .hasHeader("X-Content-Type-Options", "nosniff")
                .hasHeader(HttpHeaders.CACHE_CONTROL, "max-age=31536000, public, immutable");
    }
}
