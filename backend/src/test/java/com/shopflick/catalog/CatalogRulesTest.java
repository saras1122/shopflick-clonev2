package com.shopflick.catalog;

import com.shopflick.common.LikeEscaper;
import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** Pure catalogue rules: TC-CAT-18 and the sort names. */
class CatalogRulesTest {

    @Test
    void likeEscaperMakesWildcardsLiteral() { // TC-CAT-18
        assertThat(LikeEscaper.escape("50%_off\\now")).isEqualTo("50\\%\\_off\\\\now");
        assertThat(LikeEscaper.escape("(plain)")).isEqualTo("(plain)");
        assertThat(LikeEscaper.contains("AiR%")).isEqualTo("%air\\%%");
    }

    @Test
    void sortNamesAreTheApiValues() {
        assertThat(ProductSort.fromParam("newest")).contains(ProductSort.NEWEST);
        assertThat(ProductSort.fromParam("price_asc")).contains(ProductSort.PRICE_ASC);
        assertThat(ProductSort.fromParam("price_desc")).contains(ProductSort.PRICE_DESC);
        assertThat(ProductSort.fromParam("PRICE_ASC")).isEmpty();
        assertThat(ProductSort.fromParam(null)).isEmpty();
        assertThat(ProductSort.PRICE_ASC.param()).isEqualTo("price_asc");
        assertThat(ProductSort.PRICE_ASC.ascending()).isTrue();
        assertThat(ProductSort.NEWEST.property()).isEqualTo("createdAt");
    }

    @Test
    void queryNormalisesItsInput() {
        ProductQuery query = new ProductQuery(null, "  air  ", "newest", 0, 24);
        assertThat(query.categories()).isEmpty();
        assertThat(query.q()).isEqualTo("air");
        assertThat(new ProductQuery(null, null, "newest", 0, 24).q()).isEmpty();
    }

    @Test
    void nativeUuidColumnsAreReadInEveryShape() {
        java.util.UUID id = java.util.UUID.fromString("6f1c2a9e-4b7d-4f0e-9a1b-2c3d4e5f6a7b");
        byte[] bytes = java.nio.ByteBuffer.allocate(16).putLong(id.getMostSignificantBits())
                .putLong(id.getLeastSignificantBits()).array();
        assertThat(CatalogService.toUuid(null)).isNull();
        assertThat(CatalogService.toUuid(id)).isEqualTo(id);
        assertThat(CatalogService.toUuid(bytes)).isEqualTo(id);
        assertThat(CatalogService.toUuid(id.toString())).isEqualTo(id);
    }
}
