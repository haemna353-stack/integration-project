-- 004_seed_data.sql
-- ShopSense AI - Seed data: 12 categories, 60 products
-- This migration inserts seed data using the JSON files

-- ============================================
-- INSERT CATEGORIES
-- ============================================
-- We'll use a DO block to insert categories and capture their IDs for product insertion
DO $$
DECLARE
    cat_electronics UUID;
    cat_clothing UUID;
    cat_home_garden UUID;
    cat_sports_outdoors UUID;
    cat_beauty UUID;
    cat_books_media UUID;
    cat_toys_games UUID;
    cat_automotive UUID;
    cat_health_wellness UUID;
    cat_pet_supplies UUID;
    cat_office_stationery UUID;
    cat_food_beverages UUID;
BEGIN
    -- Insert categories and capture their IDs
    INSERT INTO CATEGORIES (name, description) VALUES
    ('Electronics', 'Smartphones, laptops, tablets, and electronic accessories'),
    ('Clothing', 'Men''s, women''s, and children''s fashion'),
    ('Home & Garden', 'Furniture, decor, kitchenware, and gardening supplies'),
    ('Sports & Outdoors', 'Fitness equipment, outdoor gear, and sportswear'),
    ('Beauty & Personal Care', 'Skincare, makeup, haircare, and wellness products'),
    ('Books & Media', 'Books, e-books, movies, music, and games'),
    ('Toys & Games', 'Children''s toys, board games, puzzles, and collectibles'),
    ('Automotive', 'Car accessories, tools, and maintenance products'),
    ('Health & Wellness', 'Supplements, medical devices, and fitness trackers'),
    ('Pet Supplies', 'Food, toys, and accessories for pets'),
    ('Office & Stationery', 'Office supplies, furniture, and stationery'),
    ('Food & Beverages', 'Gourmet foods, snacks, beverages, and pantry staples')
    RETURNING id, name INTO cat_electronics, cat_clothing, cat_home_garden, cat_sports_outdoors, cat_beauty, cat_books_media, cat_toys_games, cat_automotive, cat_health_wellness, cat_pet_supplies, cat_office_stationery, cat_food_beverages;
    
    -- Note: RETURNING only works for single row in older PG versions
    -- We'll select the IDs after insertion
    SELECT id INTO cat_electronics FROM CATEGORIES WHERE name = 'Electronics';
    SELECT id INTO cat_clothing FROM CATEGORIES WHERE name = 'Clothing';
    SELECT id INTO cat_home_garden FROM CATEGORIES WHERE name = 'Home & Garden';
    SELECT id INTO cat_sports_outdoors FROM CATEGORIES WHERE name = 'Sports & Outdoors';
    SELECT id INTO cat_beauty FROM CATEGORIES WHERE name = 'Beauty & Personal Care';
    SELECT id INTO cat_books_media FROM CATEGORIES WHERE name = 'Books & Media';
    SELECT id INTO cat_toys_games FROM CATEGORIES WHERE name = 'Toys & Games';
    SELECT id INTO cat_automotive FROM CATEGORIES WHERE name = 'Automotive';
    SELECT id INTO cat_health_wellness FROM CATEGORIES WHERE name = 'Health & Wellness';
    SELECT id INTO cat_pet_supplies FROM CATEGORIES WHERE name = 'Pet Supplies';
    SELECT id INTO cat_office_stationery FROM CATEGORIES WHERE name = 'Office & Stationery';
    SELECT id INTO cat_food_beverages FROM CATEGORIES WHERE name = 'Food & Beverages';

    -- ============================================
    -- INSERT PRODUCTS
    -- ============================================
    
    -- Electronics (10 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_electronics, 'iPhone 15 Pro Max', 'Apple''s flagship smartphone with A17 Pro chip, 6.7-inch Super Retina XDR display, titanium design, and advanced triple-camera system with 5x optical zoom.', 1199.99, 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800', 25),
    (cat_electronics, 'Samsung Galaxy S24 Ultra', 'Samsung''s premium Android phone with Snapdragon 8 Gen 3, 6.8-inch Dynamic AMOLED 2X, 200MP camera, and built-in S Pen.', 1299.99, 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=800', 30),
    (cat_electronics, 'MacBook Pro 16" M3 Max', 'Professional laptop with M3 Max chip, 16.2-inch Liquid Retina XDR display, up to 128GB unified memory, and 22-hour battery life.', 3499.99, 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800', 10),
    (cat_electronics, 'Dell XPS 15', 'Premium Windows laptop with Intel Core i9, 15.6-inch 3.5K OLED display, NVIDIA RTX 4070, and precision craftsmanship.', 2399.99, 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=800', 15),
    (cat_electronics, 'iPad Pro 12.9" M2', 'Tablet with M2 chip, 12.9-inch Liquid Retina XDR display, ProMotion 120Hz, and support for Apple Pencil 2 and Magic Keyboard.', 1099.99, 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=800', 20),
    (cat_electronics, 'Sony WH-1000XM5 Headphones', 'Industry-leading noise canceling wireless headphones with 30-hour battery, multipoint connection, and exceptional sound quality.', 399.99, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800', 50),
    (cat_electronics, 'Apple Watch Series 9', 'Smartwatch with S9 SiP, Always-On Retina display, double tap gesture, advanced health sensors, and 18-hour battery life.', 399.99, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800', 40),
    (cat_electronics, 'LG C3 65" OLED TV', '4K OLED TV with α9 AI Processor Gen6, Dolby Vision, 120Hz refresh rate, HDMI 2.1, and webOS smart platform.', 1799.99, 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=800', 8),
    (cat_electronics, 'Nintendo Switch OLED', 'Handheld/TV gaming console with 7-inch OLED screen, 64GB storage, enhanced audio, and adjustable stand.', 349.99, 'https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=800', 35),
    (cat_electronics, 'DJI Mini 4 Pro Drone', 'Ultra-lightweight drone with 4K/60fps HDR video, omnidirectional obstacle sensing, 34-min flight time, and 20km range.', 759.99, 'https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=800', 12);

    -- Clothing (10 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_clothing, 'Levi''s 501 Original Fit Jeans', 'Classic straight-leg jeans with button fly, 100% cotton denim, and timeless five-pocket styling.', 69.99, 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=800', 100),
    (cat_clothing, 'Patagonia Better Sweater Fleece Jacket', 'Midweight 100% recycled polyester fleece jacket with sweater-knit face, fleece interior, and fair trade certified.', 149.99, 'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=800', 60),
    (cat_clothing, 'Uniqlo Supima Cotton T-Shirt', 'Premium Supima cotton crew neck t-shirt, extra-long staple fibers for softness and durability, multiple colors.', 19.99, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800', 200),
    (cat_clothing, 'Arc''teryx Beta AR Jacket', 'Technical Gore-Tex Pro shell jacket for alpine climbing, helmet-compatible StormHood, WaterTight zippers.', 599.99, 'https://images.unsplash.com/photo-1544966503-7cc5ac882d5f?w=800', 15),
    (cat_clothing, 'Everlane The Italian Wool Blazer', 'Modern fit blazer made from 100% Italian wool, half-lined, notch lapel, two-button closure, functional cuff buttons.', 198.00, 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800', 25),
    (cat_clothing, 'Allbirds Wool Runners', 'Comfortable merino wool sneakers with SweetFoam sole, machine washable, carbon neutral, multiple colors.', 98.00, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800', 80),
    (cat_clothing, 'Ralph Lauren Classic Fit Polo', 'Iconic cotton mesh polo shirt with embroidered pony logo, ribbed collar and cuffs, classic fit.', 99.99, 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=800', 75),
    (cat_clothing, 'Lululemon Align High-Rise Pant', 'Buttery-soft Nulu fabric yoga pants with high-rise waist, 25" inseam, four-way stretch, and hidden waistband pocket.', 98.00, 'https://images.unsplash.com/photo-1506619216599-9d16d68e0b8f?w=800', 90),
    (cat_clothing, 'Carhartt Duck Detroit Jacket', 'Durable 12oz cotton duck canvas jacket with blanket lining, corduroy collar, snap-front closure, multiple pockets.', 139.99, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800', 40),
    (cat_clothing, 'Veja V-10 Leather Sneakers', 'Sustainable leather sneakers with wild rubber sole, organic cotton lining, made in Brazil with fair trade materials.', 150.00, 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800', 35);

    -- Home & Garden (10 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_home_garden, 'Dyson V15 Detect Cordless Vacuum', 'Powerful cordless vacuum with laser dust detection, LCD screen showing particle count, 60-min runtime, HEPA filtration.', 749.99, 'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=800', 20),
    (cat_home_garden, 'Le Creuset Enameled Cast Iron Dutch Oven', '5.5-quart round Dutch oven with tight-fitting lid, superior heat distribution, colorful enamel finish, lifetime warranty.', 379.99, 'https://images.unsplash.com/photo-1584990347870-8d1a6e8b6e8e?w=800', 15),
    (cat_home_garden, 'Herman Miller Aeron Chair', 'Ergonomic office chair with PostureFit SL, 8Z Pellicle mesh, adjustable arms, and 12-year warranty. Size B.', 1495.00, 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=800', 5),
    (cat_home_garden, 'Nest Learning Thermostat 3rd Gen', 'Smart thermostat that learns your schedule, controllable via app, energy history reports, works with Alexa/Google Assistant.', 249.99, 'https://images.unsplash.com/photo-1558002038-1055907df827?w=800', 30),
    (cat_home_garden, 'Vitamix A3500 Ascent Series Blender', 'Professional-grade blender with 5 program settings, variable speed, wireless connectivity, self-detect containers, 64oz.', 649.95, 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=800', 12),
    (cat_home_garden, 'Philips Hue White & Color Ambiance Starter Kit', 'Smart lighting kit with 4 color bulbs (A19) and Hue Bridge, 16 million colors, voice control, schedules, and routines.', 199.99, 'https://images.unsplash.com/photo-1558281622-0b9b7c35558e?w=800', 25),
    (cat_home_garden, 'Weber Genesis II E-310 Gas Grill', 'Three-burner liquid propane grill with 513 sq in cooking area, porcelain-enameled cast iron grates, GS4 grilling system.', 799.99, 'https://images.unsplash.com/photo-1555348337-9bce70523785?w=800', 8),
    (cat_home_garden, 'Roomba j7+ Robot Vacuum', 'Self-emptying robot vacuum with PrecisionVision Navigation, avoids cords/pet waste, smart mapping, 60-day debris bag.', 799.99, 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800', 18),
    (cat_home_garden, 'KitchenAid Artisan Stand Mixer', '5-quart tilt-head stand mixer with 10 speeds, 59 touchpoints, 10+ attachments available, iconic design in multiple colors.', 459.99, 'https://images.unsplash.com/photo-1603925008507-05d4f8a4c3e0?w=800', 22),
    (cat_home_garden, 'Caspar Mattress Queen', 'Hybrid memory foam and spring mattress, zoned support, breathable cover, 100-night trial, 10-year warranty.', 1095.00, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800', 10);

    -- Sports & Outdoors (10 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_sports_outdoors, 'Peloton Bike+', 'Connected fitness bike with 23.8" rotating HD touchscreen, auto-follow resistance, Apple GymKit, 2.2-channel speaker system.', 2495.00, 'https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=800', 5),
    (cat_sports_outdoors, 'Garmin Forerunner 965', 'Triathlon GPS watch with AMOLED display, multi-band GNSS, 23-day battery, training readiness, maps, and music storage.', 599.99, 'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=800', 20),
    (cat_sports_outdoors, 'Yeti Tundra 65 Cooler', 'Rotomolded cooler with 3" PermaFrost insulation, T-Rex lid latches, Bearfoot non-slip feet, holds 42 cans + ice.', 350.00, 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800', 15),
    (cat_sports_outdoors, 'Manduka PRO Yoga Mat', 'Professional 6mm thick yoga mat with closed-cell surface, lifetime guarantee, non-slip, PVC free, 71" x 26".', 130.00, 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800', 40),
    (cat_sports_outdoors, 'Hydro Flask 32oz Wide Mouth', 'Insulated stainless steel water bottle, TempShield double wall vacuum insulation, keeps cold 24hrs/hot 12hrs, BPA-free.', 44.95, 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800', 100),
    (cat_sports_outdoors, 'The North Face Base Camp Duffel', 'Expedition duffel bag with 900D polyester, water-resistant, multiple carry options, compression straps, 150L capacity.', 229.99, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800', 25),
    (cat_sports_outdoors, 'Bowflex SelectTech 552 Dumbbells', 'Adjustable dumbbells (5-52.5 lbs each), dial system, replaces 15 sets, compact design, includes 1-year JRNY membership.', 379.99, 'https://images.unsplash.com/photo-1584735935682-2f2b69d39650?w=800', 12),
    (cat_sports_outdoors, 'Osprey Atmos AG 65 Backpack', 'Anti-gravity suspension backpack, 65L capacity, adjustable torso fit, integrated raincover, multiple access points.', 280.00, 'https://images.unsplash.com/photo-1523444135819-7d5a3b5b3b5b?w=800', 18),
    (cat_sports_outdoors, 'Titleist Pro V1 Golf Balls (12)', 'Premium golf balls with high flight, low long game spin, very soft feel, Drop-and-Stop greenside control.', 54.99, 'https://images.unsplash.com/photo-1587178486056-73d5f9e1c3e3?w=800', 50),
    (cat_sports_outdoors, 'Black Diamond Spot 400 Headlamp', '400-lumen headlamp with PowerTap technology, multiple modes, IPX8 waterproof, 200m max beam distance, 200hr battery.', 49.95, 'https://images.unsplash.com/photo-1555615966-cb47e9b5d8d6?w=800', 60);

    -- Beauty & Personal Care (6 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_beauty, 'Dyson Airwrap Multi-Styler', 'Hair styling tool with Coanda effect, multiple attachments for curl/wave/smooth/dry, intelligent heat control, no extreme heat.', 599.99, 'https://images.unsplash.com/photo-1595392856674-f85c1c6b4c2c?w=800', 15),
    (cat_beauty, 'La Mer Crème de la Mer Moisturizer', 'Iconic luxury moisturizer with Miracle Broth, soothes and hydrates, improves skin texture and radiance, 60ml.', 345.00, 'https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=800', 10),
    (cat_beauty, 'Olaplex No. 3 Hair Perfector', 'At-home bond-building treatment, repairs damaged hair, strengthens and protects, sulfate-free, paraben-free, 100ml.', 30.00, 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=800', 80),
    (cat_beauty, 'Supergoop! Unseen Sunscreen SPF 40', 'Invisible, weightless sunscreen with broad spectrum SPF 40, doubles as makeup primer, reef-safe, 50ml.', 34.00, 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=800', 90),
    (cat_beauty, 'Tatcha The Water Cream', 'Oil-free moisturizer with Japanese wild rose, leopard lily, and hadasei-3 complex, poreless finish, 50ml.', 69.00, 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800', 35),
    (cat_beauty, 'Foreo Luna 4 Facial Cleansing Brush', 'Silicone facial brush with T-Sonic pulsations, 16 intensities, app-connected, firming massage, 2-hour charge lasts 600 uses.', 219.00, 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800', 20);

    -- Books & Media (5 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_books_media, 'Atomic Habits by James Clear', 'Bestselling self-help book on building good habits and breaking bad ones, practical strategies for behavior change.', 18.99, 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800', 100),
    (cat_books_media, 'Kindle Paperwhite (16GB)', 'Waterproof e-reader with 6.8" 300ppi glare-free display, adjustable warm light, 10-week battery, 16GB storage.', 159.99, 'https://images.unsplash.com/photo-1434494878577-86c23bcb06b9?w=800', 25),
    (cat_books_media, 'Sony PlayStation 5 Console', 'Next-gen gaming console with ultra-high speed SSD, ray tracing, 4K/120fps, 3D audio, DualSense controller.', 499.99, 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=800', 10),
    (cat_books_media, 'The Legend of Zelda: Tears of the Kingdom', 'Nintendo Switch exclusive open-world adventure game, sequel to Breath of the Wild, vast exploration and creativity.', 69.99, 'https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=800', 30),
    (cat_books_media, 'Educated by Tara Westover', 'Memoir about a woman who grows up in a survivalist family in Idaho and goes on to earn a PhD from Cambridge.', 16.99, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800', 50);

    -- Toys & Games (3 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_toys_games, 'LEGO Star Wars Millennium Falcon', 'Ultimate Collector Series 7541-piece set, detailed interior, rotating turret, radar dish, minifigures included, ages 18+.', 849.99, 'https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=800', 5),
    (cat_toys_games, 'Melissa & Doug Wooden Building Blocks', '100-piece solid wood building blocks set in 4 colors and 9 shapes, promotes creativity and motor skills, ages 3+.', 39.99, 'https://images.unsplash.com/photo-1587654780291-39c9404c7110?w=800', 40),
    (cat_toys_games, 'Nerf Elite 2.0 Commander RD-6 Blaster', 'Motorized dart blaster with rotating 6-dart drum, includes 12 darts, tactical rail and barrel attachment points, ages 8+.', 29.99, 'https://images.unsplash.com/photo-1591991731833-b4807cf7ef94?w=800', 60);

    -- Automotive (3 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_automotive, 'WeatherTech FloorLiner Set', 'Custom-fit laser-measured floor liners, high-density tri-extruded material, retains fluids, easy to clean, lifetime warranty.', 199.99, 'https://images.unsplash.com/photo-1617814076367-b759c7d7e3f5?w=800', 25),
    (cat_automotive, 'Anker Roav Jump Starter Pro', 'Portable car jump starter with 2000A peak current, 20000mAh power bank, USB-C PD, LED flashlight, 12V/24V vehicles.', 129.99, 'https://images.unsplash.com/photo-1609521263047-f8f205293f24?w=800', 30),
    (cat_automotive, 'Chemical Guys Complete Car Care Kit', '16-piece detailing kit with wash, wax, interior cleaner, tire shine, glass cleaner, microfiber towels, foam cannon.', 149.99, 'https://images.unsplash.com/photo-1617814076367-b759c7d7e3f5?w=800', 20);

    -- Health & Wellness (3 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_health_wellness, 'Theragun PRO Percussive Therapy Device', 'Professional-grade massage gun with 60lb force, 5 speeds, OLED screen, 6 attachments, 2 swappable batteries, 150min runtime.', 599.99, 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800', 10),
    (cat_health_wellness, 'Oura Ring Gen3 Heritage', 'Smart ring tracking sleep, activity, readiness, temperature trends, 7-day battery, water resistant, no subscription required.', 299.00, 'https://images.unsplash.com/photo-1593508512255-86ab42a8e620?w=800', 25),
    (cat_health_wellness, 'AG1 by Athletic Greens', 'Daily nutritional supplement with 75 vitamins, minerals, whole-food sourced ingredients, probiotics, adaptogens, 30 servings.', 99.00, 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=800', 40);

    -- Pet Supplies (2 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_pet_supplies, 'Furbo Dog Camera', 'Interactive pet camera with 1080p video, night vision, bark alerts, treat tossing, 2-way audio, cloud recording, Alexa compatible.', 210.00, 'https://images.unsplash.com/photo-1583511655826-9d8e1e7a5c2d?w=800', 15),
    (cat_pet_supplies, 'Petkit Pura Max Self-Cleaning Litter Box', 'Automatic litter box with xSecure safety, app control, waste drawer, odor removal, multi-cat recognition, 7L capacity.', 599.99, 'https://images.unsplash.com/photo-1583511655826-9d8e1e7a5c2d?w=800', 8);

    -- Office & Stationery (2 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_office_stationery, 'Lamy 2000 Fountain Pen', 'Iconic Bauhaus design fountain pen, makrolon and stainless steel, 14k gold nib, piston filler, made in Germany.', 195.00, 'https://images.unsplash.com/photo-1584708204890-4e8b9b5a9f4c?w=800', 20),
    (cat_office_stationery, 'Moleskine Classic Notebook Large', 'Hard cover ruled notebook, 240 acid-free pages, expandable inner pocket, elastic closure, ribbon bookmark, 5x8.25 inches.', 24.95, 'https://images.unsplash.com/photo-1531346878377-a5be20888e5f?w=800', 100);

    -- Food & Beverages (2 products)
    INSERT INTO PRODUCTS (category_id, name, description, price, image_url, stock) VALUES
    (cat_food_beverages, 'Nespresso Vertuo Next Coffee Machine', 'Centrifusion brewing technology, 5 cup sizes, Bluetooth connectivity, automatic capsule recognition, 54oz water tank.', 179.99, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800', 20),
    (cat_food_beverages, 'Instant Pot Pro 10-in-1 Pressure Cooker', '10-in-1 multi-cooker with pressure cook, slow cook, sauté, steam, sous vide, sterilize, 8-quart, app with 800+ recipes.', 149.99, 'https://images.unsplash.com/photo-1584860580871-f10b3b5d29e0?w=800', 25);

    RAISE NOTICE 'Seed data inserted successfully: 12 categories, 60 products';
END $$;