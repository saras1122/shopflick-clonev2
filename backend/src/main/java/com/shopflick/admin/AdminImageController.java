package com.shopflick.admin;

import com.shopflick.auth.SessionUser;
import com.shopflick.media.ImageDto;
import com.shopflick.media.ImageService;
import java.io.IOException;
import java.net.URI;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * I1 (F8-AC4): one image per request. The bytes decide the type, never the file name or the
 * declared content type; the storage key is generated (ImageService).
 */
@RestController
@RequestMapping("/api/admin/images")
public class AdminImageController {

    private final ImageService images;

    public AdminImageController(ImageService images) {
        this.images = images;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ImageDto> upload(@AuthenticationPrincipal SessionUser admin,
            @RequestPart("file") MultipartFile file) throws IOException {
        ImageDto image = images.store(file.getBytes(), admin.id());
        return ResponseEntity.created(URI.create(image.url())).body(image);
    }
}
