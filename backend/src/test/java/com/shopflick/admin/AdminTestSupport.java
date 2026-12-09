package com.shopflick.admin;

import com.shopflick.auth.Role;
import com.shopflick.auth.User;
import com.shopflick.media.ImageDto;
import com.shopflick.media.ImageFormatTest;
import com.shopflick.media.ImageService;
import com.shopflick.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.io.UnsupportedEncodingException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import tools.jackson.databind.json.JsonMapper;

/** Shared steps for the admin tests: admins, uploaded images and product request bodies. */
abstract class AdminTestSupport extends IntegrationTest {

    @Autowired
    ImageService images;

    @Autowired
    JsonMapper json;

    record Admin(long id, Cookie session) {
    }

    Admin newAdmin() {
        User user = createUser(Role.ADMIN);
        return new Admin(user.getId(), sessionFor(user));
    }

    User namedUser(String name, String email, Role role) {
        return userRepository.save(new User(name, email, passwordEncoder.encode(PASSWORD), role, clock.instant()));
    }

    String storedImage() {
        ImageDto image = images.store(ImageFormatTest.PNG, null);
        return image.id();
    }

    /** A valid P3 body; {@code changes} replace or add fields (a null value removes the field). */
    String productJson(Map<String, Object> changes) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("name", "Rockerz 450");
        body.put("brand", "boAt");
        body.put("categorySlug", "earphones");
        body.put("imageIds", List.of(storedImage()));
        body.put("mrp", 2990);
        body.put("sellingPrice", 1499);
        body.put("stock", 12);
        body.put("description", "Wireless headphones");
        changes.forEach((key, value) -> {
            if (value == null) {
                body.remove(key);
            } else {
                body.put(key, value);
            }
        });
        return json.writeValueAsString(body);
    }

    String productJson() {
        return productJson(Map.of());
    }

    MvcTestResult createProduct(Admin admin, String body) {
        return mvc.post().uri("/api/admin/products").with(xsrf()).cookie(admin.session())
                .contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    MvcTestResult updateProduct(Admin admin, long id, String body) {
        return mvc.put().uri("/api/admin/products/" + id).with(xsrf()).cookie(admin.session())
                .contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    long createdId(MvcTestResult result) {
        if (result.getResponse().getStatus() != 201) {
            throw new IllegalStateException("create failed: " + body(result));
        }
        return ((Number) com.jayway.jsonpath.JsonPath.read(body(result), "$.id")).longValue();
    }

    static String body(MvcTestResult result) {
        try {
            return result.getResponse().getContentAsString();
        } catch (UnsupportedEncodingException e) {
            throw new IllegalStateException(e);
        }
    }
}
