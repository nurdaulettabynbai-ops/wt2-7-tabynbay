CREATE TABLE IF NOT EXISTS shows (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 200),
    type text NOT NULL CHECK (type IN ('movie', 'series')),
    year integer NOT NULL CHECK (year BETWEEN 1888 AND EXTRACT(YEAR FROM CURRENT_DATE)::int + 1),
    status text NOT NULL CHECK (status IN ('plan', 'watching', 'done', 'dropped')),
    rating double precision CHECK (rating BETWEEN 1 AND 10),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS shows_title_type_year_unique ON shows (lower(title), type, year);
CREATE INDEX IF NOT EXISTS shows_title_idx ON shows (lower(title));
CREATE INDEX IF NOT EXISTS shows_status_idx ON shows (status);

CREATE TABLE IF NOT EXISTS genres (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 50),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS genres_name_unique ON genres (lower(name));

CREATE TABLE IF NOT EXISTS show_genres (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    show_id uuid NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
    genre_id uuid NOT NULL REFERENCES genres(id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (show_id, genre_id)
);
CREATE INDEX IF NOT EXISTS show_genres_genre_idx ON show_genres (genre_id);
-- The UNIQUE (show_id, genre_id) index covers show_id as its leading column.

CREATE TABLE IF NOT EXISTS reviews (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    show_id uuid NOT NULL REFERENCES shows(id) ON DELETE RESTRICT,
    author text NOT NULL CHECK (char_length(btrim(author)) BETWEEN 2 AND 80),
    score integer NOT NULL CHECK (score BETWEEN 1 AND 10),
    text text NOT NULL CHECK (char_length(btrim(text)) BETWEEN 1 AND 1000),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS reviews_show_author_unique ON reviews (show_id, lower(author));
CREATE INDEX IF NOT EXISTS reviews_show_idx ON reviews (show_id);
