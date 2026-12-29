-- Preserve the two editorial samples that were previously hard-coded in the public Blog page.
INSERT OR IGNORE INTO blog_posts
(id,title,slug,excerpt,content,category,status,published_at)
VALUES
('post-legacy-ai-greetings','How Personalized AI Greetings Preserve Family Memories & Identity','personalized-ai-greetings-family-memories',
'Explore how preserving your original photograph and face identity in celebration greetings brings authenticity and heartfelt emotion to birthdays and anniversaries.',
'Explore how preserving your original photograph and face identity in celebration greetings brings authenticity and heartfelt emotion to birthdays and anniversaries.',
'Celebration Guides','published','2026-12-24 00:00:00'),
('post-legacy-multilingual-wishes','Top Greeting Wishes in Hindi, Gujarati, and English','greeting-wishes-hindi-gujarati-english',
'Express your love in your mother tongue with beautifully crafted multi-language warm wishes tailored for every joyous Indian celebration.',
'Express your love in your mother tongue with beautifully crafted multi-language warm wishes tailored for every joyous Indian celebration.',
'Celebration Guides','published','2026-12-20 00:00:00');
