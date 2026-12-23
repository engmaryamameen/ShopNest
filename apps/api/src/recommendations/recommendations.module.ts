import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { RecommendationTelemetryModule } from './recommendation-telemetry.module';
import { RecommendationsService } from './recommendations.service';
import { RecommendationsController } from './recommendations.controller';

@Module({ imports: [CatalogModule, RecommendationTelemetryModule], providers: [RecommendationsService], controllers: [RecommendationsController] })
export class RecommendationsModule {}
