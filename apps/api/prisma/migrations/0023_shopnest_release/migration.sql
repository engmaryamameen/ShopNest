-- Guest Cart
-- Preserve existing account carts while permitting one securely owned guest cart.
ALTER TABLE "Cart" ALTER COLUMN "userId" DROP NOT NULL;
ALTER TABLE "Cart" ADD COLUMN "guestTokenHash" TEXT;
CREATE UNIQUE INDEX "Cart_guestTokenHash_key" ON "Cart"("guestTokenHash");
ALTER TABLE "Cart" ADD CONSTRAINT "Cart_exactly_one_owner_check"
  CHECK (("userId" IS NOT NULL) <> ("guestTokenHash" IS NOT NULL));

-- Guest Order
-- Legacy orders retain their account association and have no fabricated details.
ALTER TABLE "Order" ALTER COLUMN "userId" DROP NOT NULL;
ALTER TABLE "Order" ADD COLUMN "guestTokenHash" TEXT;
ALTER TABLE "Order" ADD COLUMN "checkoutEmail" TEXT;
ALTER TABLE "Order" ADD COLUMN "checkoutDetails" JSONB;
CREATE UNIQUE INDEX "Order_guestTokenHash_idempotencyKey_key" ON "Order"("guestTokenHash", "idempotencyKey");
CREATE INDEX "Order_checkoutEmail_userId_idx" ON "Order"("checkoutEmail", "userId");
ALTER TABLE "Order" ADD CONSTRAINT "Order_has_owner_check" CHECK ("userId" IS NOT NULL OR "guestTokenHash" IS NOT NULL);

-- Vendor Fulfillment
CREATE TABLE "VendorDeliveryArea" (
  "id" UUID PRIMARY KEY, "vendorId" UUID NOT NULL REFERENCES "Vendor"("id") ON DELETE CASCADE,
  "postalCode" TEXT NOT NULL, "feeCents" INTEGER NOT NULL CHECK ("feeCents" >= 0),
  "active" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "VendorDeliveryArea_vendorId_postalCode_key" UNIQUE ("vendorId", "postalCode")
);
CREATE TABLE "VendorPickupLocation" (
  "id" UUID PRIMARY KEY, "vendorId" UUID NOT NULL REFERENCES "Vendor"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL, "address" TEXT NOT NULL, "openingHours" TEXT NOT NULL,
  "latitude" DOUBLE PRECISION NOT NULL CHECK ("latitude" BETWEEN -90 AND 90),
  "longitude" DOUBLE PRECISION NOT NULL CHECK ("longitude" BETWEEN -180 AND 180),
  "active" BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX "VendorPickupLocation_vendorId_active_idx" ON "VendorPickupLocation"("vendorId", "active");
CREATE UNIQUE INDEX "VendorPickupLocation_id_vendorId_key" ON "VendorPickupLocation"("id", "vendorId");
CREATE UNIQUE INDEX "VendorOffer_id_vendorId_key" ON "VendorOffer"("id", "vendorId");
CREATE TABLE "PickupStock" (
  "id" UUID PRIMARY KEY, "vendorId" UUID NOT NULL, "locationId" UUID NOT NULL,
  "vendorOfferId" UUID NOT NULL,
  "quantity" INTEGER NOT NULL CHECK ("quantity" >= 0),
  FOREIGN KEY ("locationId", "vendorId") REFERENCES "VendorPickupLocation"("id", "vendorId") ON DELETE CASCADE,
  FOREIGN KEY ("vendorOfferId", "vendorId") REFERENCES "VendorOffer"("id", "vendorId") ON DELETE CASCADE,
  CONSTRAINT "PickupStock_locationId_vendorOfferId_key" UNIQUE ("locationId", "vendorOfferId")
);

-- Fulfillment Snapshot
ALTER TABLE "VendorOrder" ADD COLUMN "fulfillmentSnapshot" JSONB;
ALTER TABLE "VendorOrder" ADD COLUMN "deliveryFeeCents" INTEGER NOT NULL DEFAULT 0 CHECK ("deliveryFeeCents" >= 0);

-- Test Payment Operation
CREATE TABLE "TestPaymentOperation" (
  "id" UUID PRIMARY KEY,
  "operationKey" TEXT NOT NULL UNIQUE,
  "kind" TEXT NOT NULL CHECK ("kind" IN ('CHARGE', 'REFUND')),
  "amountCents" INTEGER NOT NULL CHECK ("amountCents" >= 0),
  "currency" TEXT NOT NULL,
  "chargeRef" TEXT,
  "status" TEXT NOT NULL CHECK ("status" IN ('SUCCEEDED', 'DECLINED')),
  "providerRef" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Ready For Pickup
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'READY_FOR_PICKUP';

-- Payment Request Fingerprint
ALTER TABLE "TestPaymentOperation" ADD COLUMN "requestFingerprint" TEXT;

-- Product Content
CREATE TABLE "ProductContentAttribute" (
  "id" UUID NOT NULL PRIMARY KEY,
  "productId" UUID NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE,
  "groupName" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "value" JSONB NOT NULL,
  "valueType" TEXT NOT NULL,
  "unit" TEXT,
  "position" INTEGER NOT NULL DEFAULT 0,
  "source" TEXT,
  "sourceKey" TEXT,
  "sourceLabel" TEXT,
  "original" JSONB,
  "manuallyEdited" BOOLEAN NOT NULL DEFAULT false,
  "hidden" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "ProductContentAttribute_productId_source_sourceKey_key" ON "ProductContentAttribute"("productId", "source", "sourceKey");
CREATE INDEX "ProductContentAttribute_productId_position_idx" ON "ProductContentAttribute"("productId", "position");
CREATE TABLE "ProductSourceRecord" (
  "id" UUID NOT NULL PRIMARY KEY,
  "sourceId" UUID NOT NULL UNIQUE REFERENCES "ProductSource"("id") ON DELETE CASCADE,
  "payload" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
