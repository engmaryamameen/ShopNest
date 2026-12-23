CREATE TABLE "RecommendationInteraction" (
  "id" UUID NOT NULL,
  "requestId" UUID NOT NULL,
  "productId" UUID NOT NULL,
  "seedProductId" UUID NOT NULL,
  "placement" VARCHAR(40) NOT NULL,
  "rank" INTEGER NOT NULL CHECK ("rank" BETWEEN 1 AND 24),
  "modelVersion" VARCHAR(80) NOT NULL,
  "reason" VARCHAR(40) NOT NULL,
  "servedAt" TIMESTAMP(3) NOT NULL,
  "impressedAt" TIMESTAMP(3),
  "clickedAt" TIMESTAMP(3),
  "addedAt" TIMESTAMP(3),
  "cartId" UUID,
  "orderItemId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RecommendationInteraction_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "RecommendationInteraction_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "RecommendationInteraction_seedProductId_fkey" FOREIGN KEY ("seedProductId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "RecommendationInteraction_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "Cart"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "RecommendationInteraction_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "RecommendationInteraction_requestId_productId_key" ON "RecommendationInteraction"("requestId", "productId");
CREATE INDEX "RecommendationInteraction_createdAt_idx" ON "RecommendationInteraction"("createdAt");
CREATE INDEX "RecommendationInteraction_cartId_addedAt_idx" ON "RecommendationInteraction"("cartId", "addedAt");
CREATE INDEX "RecommendationInteraction_modelVersion_servedAt_idx" ON "RecommendationInteraction"("modelVersion", "servedAt");
