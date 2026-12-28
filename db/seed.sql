-- Deterministic, repeatable seed; retains A2 show identifiers.

INSERT INTO shows (id,title,type,year,status,rating,created_at,updated_at) VALUES

    ('6586c112-e609-4931-832b-bf80481c8b69', 'Interstellar', 'movie', 2014, 'done', 9.5, '2026-12-10T12:00:00.000Z', '2026-12-10T12:00:00.000Z'),
    ('4750119d-aa8a-4e99-a45a-e24c1f63287c', 'The Dark Knight', 'movie', 2008, 'done', 9, '2026-12-11T12:00:00.000Z', '2026-12-11T12:00:00.000Z'),
    ('30a3acff-87b5-4993-8f9a-aa86bd793407', 'Inception', 'movie', 2010, 'plan', NULL, '2026-12-12T12:00:00.000Z', '2026-12-12T12:00:00.000Z'),
    ('4f0d22d8-dfe1-4115-810d-c0861a24cea5', 'Stranger Things', 'series', 2016, 'watching', 8.5, '2026-12-13T12:00:00.000Z', '2026-12-13T12:00:00.000Z'),
    ('ae8fe03b-6c31-4db4-851a-b13ca05b5ac9', 'Breaking Bad', 'series', 2008, 'done', 9.8, '2026-12-14T12:00:00.000Z', '2026-12-14T12:00:00.000Z'),
    ('38001429-6083-46b8-844d-9eae215d64c7', 'The Bear', 'series', 2022, 'watching', 8, '2026-12-15T12:00:00.000Z', '2026-12-15T12:00:00.000Z'),
    ('ca22b1ac-4169-4021-ae71-617d23eeb1cc', 'Dune: Part Two', 'movie', 2024, 'plan', NULL, '2026-12-16T12:00:00.000Z', '2026-12-16T12:00:00.000Z'),
    ('e411b43b-b1fd-45f3-a94e-ba9733bb0386', 'The Queen''s Gambit', 'series', 2020, 'done', 8.8, '2026-12-17T12:00:00.000Z', '2026-12-17T12:00:00.000Z'),
    ('ca4e0302-7232-4f86-a8e4-60c03f1597d5', 'The Witcher', 'series', 2019, 'dropped', 6, '2026-12-18T12:00:00.000Z', '2026-12-18T12:00:00.000Z'),
    ('5183eee3-163c-4c2e-9632-aaafb5f29875', 'Tabynbay Nurdaulet — Student Film', 'movie', 2026, 'plan', NULL, '2026-12-18T12:00:00.000Z', '2026-12-18T12:00:00.000Z'),
    ('72944d54-a048-4dd0-a492-84e6c7bf8429', 'Avatar', 'movie', 2009, 'plan', 9, '2026-12-21T12:16:17.481Z', '2026-12-21T12:16:17.481Z')
ON CONFLICT DO NOTHING;

INSERT INTO genres (name) VALUES ('Action'), ('Adventure'), ('Comedy'), ('Crime'), ('Documentary'), ('Drama'), ('Fantasy'), ('Mystery'), ('Science fiction'), ('Thriller') ON CONFLICT DO NOTHING;

INSERT INTO show_genres (show_id,genre_id)
SELECT s.id,g.id FROM (VALUES
    ('6586c112-e609-4931-832b-bf80481c8b69'::uuid, 'Science fiction'),
    ('6586c112-e609-4931-832b-bf80481c8b69'::uuid, 'Drama'),
    ('4750119d-aa8a-4e99-a45a-e24c1f63287c'::uuid, 'Action'),
    ('4750119d-aa8a-4e99-a45a-e24c1f63287c'::uuid, 'Crime'),
    ('30a3acff-87b5-4993-8f9a-aa86bd793407'::uuid, 'Science fiction'),
    ('30a3acff-87b5-4993-8f9a-aa86bd793407'::uuid, 'Thriller'),
    ('4f0d22d8-dfe1-4115-810d-c0861a24cea5'::uuid, 'Science fiction'),
    ('4f0d22d8-dfe1-4115-810d-c0861a24cea5'::uuid, 'Mystery'),
    ('ae8fe03b-6c31-4db4-851a-b13ca05b5ac9'::uuid, 'Crime'),
    ('ae8fe03b-6c31-4db4-851a-b13ca05b5ac9'::uuid, 'Drama'),
    ('38001429-6083-46b8-844d-9eae215d64c7'::uuid, 'Drama'),
    ('38001429-6083-46b8-844d-9eae215d64c7'::uuid, 'Comedy'),
    ('ca22b1ac-4169-4021-ae71-617d23eeb1cc'::uuid, 'Science fiction'),
    ('ca22b1ac-4169-4021-ae71-617d23eeb1cc'::uuid, 'Adventure'),
    ('e411b43b-b1fd-45f3-a94e-ba9733bb0386'::uuid, 'Drama'),
    ('ca4e0302-7232-4f86-a8e4-60c03f1597d5'::uuid, 'Fantasy'),
    ('ca4e0302-7232-4f86-a8e4-60c03f1597d5'::uuid, 'Action'),
    ('5183eee3-163c-4c2e-9632-aaafb5f29875'::uuid, 'Documentary'),
    ('72944d54-a048-4dd0-a492-84e6c7bf8429'::uuid, 'Action'),
    ('72944d54-a048-4dd0-a492-84e6c7bf8429'::uuid, 'Adventure')
) AS v(show_id,genre) JOIN shows s ON s.id=v.show_id JOIN genres g ON lower(g.name)=lower(v.genre)
ON CONFLICT DO NOTHING;

INSERT INTO reviews (show_id,author,score,text)
SELECT s.id,v.author,v.score,v.body FROM (VALUES
    ('6586c112-e609-4931-832b-bf80481c8b69'::uuid, 'Tabynbay Nurdaulet', 10, 'A moving story about exploration and family.'),
    ('6586c112-e609-4931-832b-bf80481c8b69'::uuid, 'Amina', 9, 'The visuals and music are excellent.'),
    ('4750119d-aa8a-4e99-a45a-e24c1f63287c'::uuid, 'Arman', 9, 'Strong characters and an engaging story.'),
    ('4f0d22d8-dfe1-4115-810d-c0861a24cea5'::uuid, 'Dana', 8, 'A great mystery series.'),
    ('ae8fe03b-6c31-4db4-851a-b13ca05b5ac9'::uuid, 'Ali', 10, 'Excellent character development.'),
    ('38001429-6083-46b8-844d-9eae215d64c7'::uuid, 'Diana', 8, 'A very engaging drama.'),
    ('e411b43b-b1fd-45f3-a94e-ba9733bb0386'::uuid, 'Miras', 9, 'A compelling story about chess.')
) AS v(show_id,author,score,body) JOIN shows s ON s.id=v.show_id
ON CONFLICT DO NOTHING;
