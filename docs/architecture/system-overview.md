# System Overview

## Product goal

Transform complex Washington fishing regulations into a clear, trustworthy, and mobile-friendly decision experience.

Instead of forcing anglers to interpret long regulation documents, the system answers:

- What species can I target today?
- What can I legally retain?
- What gear restrictions apply?
- What limits and size requirements exist?
- Which emergency rules override normal regulations?

## High-level architecture

```text
                +----------------------+
                |   WDFW Rule Sources  |
                +----------+-----------+
                           |
                    ingest/normalize
                           |
                +----------v-----------+
                | Rules Processing API |
                +----------+-----------+
                           |
             structured regulations DB
                           |
        +------------------+------------------+
        |                                     |
+-------v--------+                   +--------v--------+
| Rules Engine   |                   | Admin Console   |
| Decision Layer |                   | Validation Tools|
+-------+--------+                   +--------+--------+
        |                                     |
        +------------------+------------------+
                           |
                  Mobile App API
                           |
                +----------v-----------+
                | iOS / Android Client |
                +----------------------+
```

## Initial technology choices

### Mobile

- Expo + React Native
- TypeScript
- React Query / TanStack Query
- Mapbox or MapLibre
- Zustand or Redux Toolkit

### Backend

- Node.js + NestJS
- PostgreSQL + PostGIS
- Redis caching
- OpenAPI-generated clients

### Shared packages

- Shared regulation schemas
- Rule-evaluation engine
- Type-safe API contracts

## Safety-critical areas

Fishing regulations are effectively compliance data.

The system must:

- preserve source traceability
- support emergency-rule overrides
- expose last-updated timestamps
- avoid hallucinated summaries
- clearly identify uncertain or unsupported cases

## Non-goals for MVP

- Real-time official WDFW license integration
- Automated AI-only parsing without validation
- Full freshwater coverage
- Offline-first synchronization
- Social/community features
