CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user'
    CHECK (role IN ('user','moderator')),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
--новая бд

CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE items (
  id SERIAL PRIMARY KEY,
  owner_id INT NOT NULL REFERENCES users(id),
  category_id INT NOT NULL REFERENCES categories(id),
  title VARCHAR(150) NOT NULL,
  description TEXT,
  image_path TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'available'
    CHECK (status IN ('available','exchanged'))
);

CREATE TABLE exchange_offers (
  id SERIAL PRIMARY KEY,
  initiator_id INT NOT NULL REFERENCES users(id),
  receiver_id INT NOT NULL REFERENCES users(id),
  offered_item_id INT NOT NULL REFERENCES items(id),
  requested_item_id INT NOT NULL REFERENCES items(id),
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','confirmed','rejected')),
  initiator_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  receiver_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CHECK (initiator_id <> receiver_id)
);

CREATE TABLE reviews (
  id SERIAL PRIMARY KEY,
  offer_id INT NOT NULL REFERENCES exchange_offers(id),
  author_id INT NOT NULL REFERENCES users(id),
  target_id INT NOT NULL REFERENCES users(id),
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (offer_id, author_id)
);
