package com.shopflick.analytics;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Random;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * T7.03: fills the database with demo orders spread over the last five years, so the analytics
 * views have something to show and the 10,000-order performance check has data. Dev and tests only
 * ({@link DemoOrdersOnStartup}); the orders belong to one demo account that cannot sign in.
 */
@Component
public class DemoOrderGenerator {

    static final String DEMO_EMAIL = "demo.orders@example.com";
    private static final List<String> CITIES = List.of("Delhi", "Mumbai", "Bengaluru", "Chennai", "Kolkata",
            "Hyderabad", "Pune", "Ahmedabad", "Jaipur", "Lucknow", "Kochi", "Indore", "Bhopal", "Surat");
    private static final List<String> STATUSES = List.of("DELIVERED", "DELIVERED", "DELIVERED", "SHIPPED",
            "IN_TRANSIT", "PENDING", "CANCELLED");
    private static final BigDecimal FEE = new BigDecimal("100.00");

    private record Item(long id, String name, String category, UUID image, BigDecimal price) {
    }

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public DemoOrderGenerator(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** Inserts {@code count} orders of 1–3 existing products; returns how many were made (0 without products). */
    @Transactional
    public int generate(int count, long seed) {
        List<Item> products = jdbc.query("""
                SELECT p.id, p.name, c.slug, p.selling_price,
                       (SELECT pi.image_id FROM product_images pi WHERE pi.product_id = p.id AND pi.position = 0) AS image
                  FROM products p JOIN categories c ON c.id = p.category_id""",
                (rs, i) -> new Item(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getObject(5, UUID.class),
                        rs.getBigDecimal(4)));
        if (products.isEmpty() || count <= 0) {
            return 0;
        }
        long userId = demoUser();
        Random random = new Random(seed);
        Instant now = clock.instant();
        long span = Duration.ofDays(5 * 365).toSeconds();
        for (int n = 0; n < count; n++) {
            Instant at = now.minusSeconds((long) (random.nextDouble() * span));
            int lines = 1 + random.nextInt(3);
            List<Item> chosen = random.ints(0, products.size()).distinct().limit(Math.min(lines, products.size()))
                    .mapToObj(products::get).toList();
            int[] quantities = chosen.stream().mapToInt(i -> 1 + random.nextInt(3)).toArray();
            BigDecimal subtotal = BigDecimal.ZERO;
            int units = 0;
            for (int i = 0; i < chosen.size(); i++) {
                subtotal = subtotal.add(chosen.get(i).price().multiply(BigDecimal.valueOf(quantities[i])));
                units += quantities[i];
            }
            String status = STATUSES.get(random.nextInt(STATUSES.size()));
            long orderId = insertOrder(userId, status, CITIES.get(random.nextInt(CITIES.size())), units, subtotal, at);
            for (int i = 0; i < chosen.size(); i++) {
                Item item = chosen.get(i);
                jdbc.update("""
                        INSERT INTO order_items (order_id, product_id, product_name, category_slug, image_id,
                                                 unit_price, quantity, line_total)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)""", orderId, item.id(), item.name(), item.category(),
                        item.image(), item.price(), quantities[i],
                        item.price().multiply(BigDecimal.valueOf(quantities[i])));
            }
            jdbc.update("""
                    INSERT INTO order_status_history (order_id, from_status, to_status, actor, changed_at)
                    VALUES (?, NULL, 'PENDING', 'SHOPPER', ?)""", orderId, Timestamp.from(at));
        }
        return count;
    }

    private long insertOrder(long userId, String status, String city, int units, BigDecimal subtotal, Instant at) {
        int year = at.atOffset(ZoneOffset.UTC).getYear();
        long seq = jdbc.queryForObject("SELECT NEXT VALUE FOR order_number_seq", Long.class);
        GeneratedKeyHolder keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var s = connection.prepareStatement("""
                    INSERT INTO orders (order_number, user_id, status, ship_full_name, ship_email, ship_mobile,
                                        ship_address, ship_pincode, ship_city, item_count, subtotal, fee, fee_label,
                                        total, estimated_delivery, created_at, updated_at)
                    VALUES (?, ?, ?, 'Demo Shopper', ?, '9876543210', '1 Demo Street', '110001', ?, ?, ?, ?, 'Tax',
                            ?, ?, ?, ?)""", new String[] {"ID"});
            s.setString(1, "SF-%d-%06d".formatted(year, seq));
            s.setLong(2, userId);
            s.setString(3, status);
            s.setString(4, DEMO_EMAIL);
            s.setString(5, city);
            s.setInt(6, units);
            s.setBigDecimal(7, subtotal);
            s.setBigDecimal(8, FEE);
            s.setBigDecimal(9, subtotal.add(FEE));
            s.setObject(10, LocalDate.ofInstant(at, ZoneOffset.UTC).plusDays(5));
            s.setTimestamp(11, Timestamp.from(at));
            s.setTimestamp(12, Timestamp.from(at));
            return s;
        }, keys);
        return keys.getKey().longValue();
    }

    private long demoUser() {
        List<Long> existing = jdbc.queryForList("SELECT id FROM users WHERE email = ?", Long.class, DEMO_EMAIL);
        if (!existing.isEmpty()) {
            return existing.getFirst();
        }
        GeneratedKeyHolder keys = new GeneratedKeyHolder();
        Timestamp now = Timestamp.from(clock.instant());
        jdbc.update(connection -> {
            // "!" is not a BCrypt hash, so nobody can sign in as the demo shopper.
            var s = connection.prepareStatement("""
                    INSERT INTO users (name, email, password_hash, role, password_changed_at, created_at, updated_at)
                    VALUES ('Demo Shopper', ?, '!', 'GENERAL', ?, ?, ?)""", new String[] {"ID"});
            s.setString(1, DEMO_EMAIL);
            s.setTimestamp(2, now);
            s.setTimestamp(3, now);
            s.setTimestamp(4, now);
            return s;
        }, keys);
        return keys.getKey().longValue();
    }
}
