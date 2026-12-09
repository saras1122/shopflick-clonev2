package com.shopflick.media;

/** A stored image as the API reports it (I1 response). */
public record ImageDto(String id, String url, String contentType, long sizeBytes) {
}
