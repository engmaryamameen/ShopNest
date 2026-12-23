-- One real order line may be attributed to at most one recommendation exposure.
CREATE UNIQUE INDEX "RecommendationInteraction_orderItemId_key" ON "RecommendationInteraction"("orderItemId");
