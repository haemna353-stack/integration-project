-- 003_recommendations_table.sql
-- ShopSense AI - Confirm RECOMMENDATIONS table exists with proper indexes
-- This migration verifies the RECOMMENDATIONS table from 001_initial_schema.sql
-- and ensures indexes on (user_id, generated_at) are in place

-- The RECOMMENDATIONS table was created in 001_initial_schema.sql
-- This migration confirms the table structure and adds any additional indexes if needed

-- Verify RECOMMENDATIONS table exists with correct structure
DO $$
BEGIN
    -- Check table exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'RECOMMENDATIONS'
    ) THEN
        RAISE EXCEPTION 'RECOMMENDATIONS table does not exist. Run 001_initial_schema.sql first.';
    END IF;

    -- Check required columns exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'RECOMMENDATIONS' AND column_name = 'user_id'
    ) THEN
        RAISE EXCEPTION 'RECOMMENDATIONS table missing user_id column';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'RECOMMENDATIONS' AND column_name = 'generated_at'
    ) THEN
        RAISE EXCEPTION 'RECOMMENDATIONS table missing generated_at column';
    END IF;

    RAISE NOTICE 'RECOMMENDATIONS table verified successfully';
END $$;

-- Ensure composite index on (user_id, generated_at) exists for efficient user recommendation queries
-- This index is critical for fetching latest recommendations per user
CREATE INDEX IF NOT EXISTS idx_recommendations_user_generated ON RECOMMENDATIONS(user_id, generated_at DESC);

-- Ensure index on product_id for reverse lookups
CREATE INDEX IF NOT EXISTS idx_recommendations_product_id ON RECOMMENDATIONS(product_id);

-- Ensure index on model_type for analytics queries
CREATE INDEX IF NOT EXISTS idx_recommendations_model_type ON RECOMMENDATIONS(model_type);

-- Comment on table
COMMENT ON TABLE RECOMMENDATIONS IS 'Stores AI-generated product recommendations for users. Each row represents a recommended product with score and model type.';

-- Comments on columns
COMMENT ON COLUMN RECOMMENDATIONS.user_id IS 'Reference to the user receiving the recommendation';
COMMENT ON COLUMN RECOMMENDATIONS.product_id IS 'Reference to the recommended product';
COMMENT ON COLUMN RECOMMENDATIONS.score IS 'Recommendation confidence score (0.0 to 1.0)';
COMMENT ON COLUMN RECOMMENDATIONS.model_type IS 'Model that generated this recommendation: content_based, collaborative, or hybrid';
COMMENT ON COLUMN RECOMMENDATIONS.generated_at IS 'Timestamp when recommendation was generated';