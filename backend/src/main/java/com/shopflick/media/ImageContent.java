package com.shopflick.media;

import java.util.UUID;

/** The bytes of one image, ready to send. */
public record ImageContent(UUID id, String contentType, byte[] bytes) {

    /** A strong validator: an image id never changes its bytes. */
    public String etag() {
        return "\"" + id + "\"";
    }
}
