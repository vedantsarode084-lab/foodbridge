-- FoodBridge database schema
-- Works on MySQL 8 and on H2 (MySQL compatibility mode, used by default for zero-setup runs).
-- Every statement ends with a semicolon at the end of a line.

CREATE TABLE IF NOT EXISTS users (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    email          VARCHAR(150) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,
    role           VARCHAR(20)  NOT NULL CHECK (role IN ('supermarket', 'ngo', 'admin')),
    org_name       VARCHAR(150) NOT NULL,
    address        VARCHAR(255),
    contact        VARCHAR(20),
    is_verified    BOOLEAN      NOT NULL DEFAULT FALSE,
    is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
    latitude       DECIMAL(9,6),
    longitude      DECIMAL(9,6),
    capacity_kg    INT,
    meals_served   INT          NOT NULL DEFAULT 0,
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory_items (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    supermarket_id  BIGINT        NOT NULL,
    item_name       VARCHAR(150)  NOT NULL,
    category        VARCHAR(50)   NOT NULL,
    quantity        DECIMAL(10,2) NOT NULL CHECK (quantity >= 0),
    unit            VARCHAR(20)   NOT NULL DEFAULT 'kg',
    expiry_date     DATE          NOT NULL,
    created_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_inventory_supermarket FOREIGN KEY (supermarket_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_inventory_supermarket (supermarket_id),
    INDEX idx_inventory_expiry (expiry_date)
);

CREATE TABLE IF NOT EXISTS donations (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    supermarket_id  BIGINT        NOT NULL,
    ngo_id          BIGINT        NOT NULL,
    total_kg        DECIMAL(10,2) NOT NULL,
    status          VARCHAR(20)   NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','confirmed','cancelled','awaiting_pickup','picked_up',
                          'in_transit','delayed','delivered','partial_delivery')),
    scheduled_date  DATE,
    pickup_time     VARCHAR(20),
    route_type      VARCHAR(20),
    estimated_time  INT,
    distance_km     DECIMAL(8,2),
    created_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_donation_supermarket FOREIGN KEY (supermarket_id) REFERENCES users(id),
    CONSTRAINT fk_donation_ngo         FOREIGN KEY (ngo_id)         REFERENCES users(id),
    INDEX idx_donation_supermarket (supermarket_id),
    INDEX idx_donation_ngo (ngo_id),
    INDEX idx_donation_status (status)
);

-- One row per inventory item inside a donation.
-- item_name / quantity are copied (snapshot) so the history survives after the
-- inventory row is deleted when the donation is delivered.
CREATE TABLE IF NOT EXISTS donation_items (
    id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
    donation_id        BIGINT        NOT NULL,
    inventory_item_id  BIGINT,
    item_name          VARCHAR(150)  NOT NULL,
    quantity           DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_di_donation  FOREIGN KEY (donation_id)       REFERENCES donations(id) ON DELETE CASCADE,
    CONSTRAINT fk_di_inventory FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE SET NULL,
    INDEX idx_di_donation (donation_id),
    INDEX idx_di_inventory (inventory_item_id)
);

CREATE TABLE IF NOT EXISTS deliveries (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    donation_id     BIGINT       NOT NULL UNIQUE,
    status          VARCHAR(20)  NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled','picked_up','in_transit','delivered')),
    driver_name     VARCHAR(100) NOT NULL,
    vehicle_number  VARCHAR(30)  NOT NULL,
    eta_minutes     INT          NOT NULL DEFAULT 0,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_delivery_donation FOREIGN KEY (donation_id) REFERENCES donations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT       NOT NULL,
    message     VARCHAR(500) NOT NULL,
    type        VARCHAR(20)  NOT NULL DEFAULT 'info' CHECK (type IN ('info','warning','success')),
    is_read     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notification_user (user_id)
);
