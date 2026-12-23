import { Module } from '@nestjs/common';
import { RecommendationTicketService } from './recommendation-ticket.service';
import { RecommendationEventsService } from './recommendation-events.service';

@Module({ providers: [RecommendationTicketService, RecommendationEventsService], exports: [RecommendationTicketService, RecommendationEventsService] })
export class RecommendationTelemetryModule {}
