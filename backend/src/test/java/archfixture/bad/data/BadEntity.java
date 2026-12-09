package archfixture.bad.data;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

/** Fixture for ArchitectureTest only: never scanned by the application (outside com.shopflick). */
@Entity
public class BadEntity {
    @Id
    public Long id;
}
