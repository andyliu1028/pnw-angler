// Generated from openapi.json by generate.mjs. Do not edit.
export interface paths {
    "/api/v1/areas": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List marine areas */
        get: operations["areas"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/species": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List species */
        get: operations["species"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/alerts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List emergency changes applicable on the requested date */
        get: operations["alerts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/areas/{areaId}/regulations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read area rules for a Pacific calendar date */
        get: operations["regulations"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/fish-identification/availability": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Check whether hosted Fish ID accepts invited testers */
        get: operations["fishIdentificationAvailability"];
        put?: never;
        /**
         * Verify an invite for hosted Fish ID
         * @description Checks the invite independently of photo recognition availability. Failed guesses share a cooldown with the guide and photo uploads.
         */
        post: operations["verifyFishIdInvite"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/fish-identification": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get the fish species guide
         * @description Reads the server's guide or a photo from the verified private publication without calling Fishial or spending recognition allowance. Hosted Preview requires a valid invite. Local development can use a test guide.
         */
        get: operations["fishIdGuide"];
        put?: never;
        /** Identify fish in a photo using Fishial */
        post: operations["fishIdentification"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/snapshot.json": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read the dated WDFW Washington marine regulations snapshot
         * @description The response represents the stated Pacific calendar date. It carries no live or emergency freshness guarantee.
         */
        get: operations["snapshot"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/preview-snapshot.json": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read the dated WDFW Washington statewide Preview regulations snapshot
         * @description The response represents the stated Pacific calendar date. It carries no live or emergency freshness guarantee.
         */
        get: operations["previewSnapshot"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/marine-boundaries.json": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read the simplified WDFW Washington marine area boundaries */
        get: operations["marineBoundaries"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Id: string;
        Area: {
            id: components["schemas"]["Id"];
            name: string;
        };
        Species: {
            id: components["schemas"]["Id"];
            name: string;
        };
        /** @enum {string} */
        Status: "open" | "restricted" | "closed" | "unknown" | "catch_and_release";
        Alert: {
            id: components["schemas"]["Id"];
            areaId: components["schemas"]["Id"];
            speciesId: components["schemas"]["Id"];
            status: components["schemas"]["Status"];
            title: string;
        };
        Rule: {
            speciesId: components["schemas"]["Id"];
            status: components["schemas"]["Status"];
            /** @enum {string} */
            confidence: "reviewed" | "source_verified" | "unknown";
            /** Format: uri */
            sourceUrl: string | null;
            limit: string | null;
        };
        /** Format: date-time */
        WdfwSyncTime: string;
        Rules: {
            areaId: components["schemas"]["Id"];
            queryDate: components["schemas"]["Date"];
            datasetVersion: string;
            lastUpdated: components["schemas"]["Date"];
            /** @enum {string} */
            cacheStatus: "fresh" | "stale" | "expired";
            /** @description False means emergency changes have not been verified for this date. Treat permissions as unknown. */
            emergencyVerified: boolean;
            rows: components["schemas"]["Rule"][];
        };
        FishIdentificationAvailability: {
            /** @constant */
            enabled: true;
            /** @constant */
            accessCodeRequired: true;
        };
        FishIdInviteVerification: {
            enabled: boolean;
            /** @constant */
            accessCodeRequired: true;
        };
        FishIdGuide: {
            commonName: string;
            scientificName: string;
            traits: string;
            /** Format: uri */
            sourceUrl: string;
        }[];
        FishIdGuideV2: {
            commonName: string;
            scientificName: string;
            traits: string;
            /** Format: uri */
            sourceUrl: string;
            image?: {
                /** Format: uri */
                url: string;
                /** Format: uri */
                sourceUrl: string;
                credit: string;
            };
        }[];
        FishIdGuideV3: {
            commonName: string;
            scientificName: string;
            traits: string;
            /** Format: uri */
            sourceUrl: string;
            image?: {
                /** Format: uri */
                url: string;
                /** Format: uri */
                sourceUrl: string;
                credit: string;
            };
            salmonCard?: {
                /** @enum {string} */
                assetId: "chinook" | "coho" | "pink" | "chum" | "sockeye";
                body: string;
                jaw: string;
                tail: string;
            };
            rockfishProfile?: {
                /** @enum {string} */
                assetId?: "black" | "canary" | "copper" | "quillback" | "yelloweye";
                description: string;
            };
        }[];
        FishIdGuideV4: {
            commonName: string;
            scientificName: string;
            traits: string;
            /** Format: uri */
            sourceUrl: string;
            image?: {
                /** Format: uri */
                url: string;
                /** Format: uri */
                sourceUrl: string;
                credit: string;
            };
            salmonCard?: {
                /** @enum {string} */
                assetId: "chinook" | "coho" | "pink" | "chum" | "sockeye";
                body: string;
                jaw: string;
                tail: string;
            };
            rockfishProfile?: {
                /** @enum {string} */
                assetId?: "black" | "canary" | "copper" | "quillback" | "yelloweye";
                description: string;
            };
            photos?: components["schemas"]["FishIdGuidePhoto"][];
        }[];
        FishIdGuidePhoto: {
            asset: string;
            alt: string;
            /** Format: uri */
            sourceUrl: string;
            credit: string;
            label?: string;
            notes?: string;
        };
        MarineBoundaries: {
            /** Format: uri */
            source: string;
            bounds: number[];
            areas: {
                [key: string]: number[][][][];
            };
        };
        FishIdentification: {
            fish: {
                matches: components["schemas"]["FishMatch"][];
            }[];
        };
        FishMatch: {
            commonName: string;
            scientificName: string;
            confidence: number;
        };
        Error: {
            error: string;
        };
        Areas: components["schemas"]["Area"][];
        SpeciesList: components["schemas"]["Species"][];
        Alerts: components["schemas"]["Alert"][];
        /** Format: date */
        Date: string;
        SnapshotRule: {
            areaId: components["schemas"]["Id"];
            speciesId: components["schemas"]["Id"];
            status: components["schemas"]["Status"];
            season: string;
            detail: string;
            /** Format: uri */
            sourceUrl: string;
            additionalSourceUrls?: string[];
            limit?: string;
        };
        RegulationsSnapshot: {
            /** @description Pacific calendar date represented by this published snapshot. */
            date: components["schemas"]["Date"];
            areas: components["schemas"]["Areas"];
            species: components["schemas"]["SpeciesList"];
            rules: components["schemas"]["SnapshotRule"][];
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: {
        /** @description Production clients require live. Preview may use explicitly marked samples or a reference server. */
        DataSource: "live" | "demo" | "reference";
    };
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    areas: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description List marine areas */
            200: {
                headers: {
                    "X-PNW-Data": components["headers"]["DataSource"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Areas"];
                };
            };
            /** @description Request failed or data unavailable */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    species: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description List species */
            200: {
                headers: {
                    "X-PNW-Data": components["headers"]["DataSource"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SpeciesList"];
                };
            };
            /** @description Request failed or data unavailable */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    alerts: {
        parameters: {
            query: {
                date: components["schemas"]["Date"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description List emergency changes applicable on the requested date */
            200: {
                headers: {
                    "X-PNW-Data": components["headers"]["DataSource"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Alerts"];
                };
            };
            /** @description Request failed or data unavailable */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    regulations: {
        parameters: {
            query: {
                date: components["schemas"]["Date"];
            };
            header?: never;
            path: {
                areaId: components["schemas"]["Id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Read area rules for a Pacific calendar date */
            200: {
                headers: {
                    "X-PNW-Data": components["headers"]["DataSource"];
                    /** @description Last successful WDFW sync for the rules snapshot. Include only on live responses when the sync time is known. */
                    "X-PNW-WDFW-Synced-At"?: components["schemas"]["WdfwSyncTime"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Rules"];
                };
            };
            /** @description Request failed or data unavailable */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    fishIdentificationAvailability: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Fish ID is configured and has a request allowance */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FishIdentificationAvailability"];
                };
            };
            /** @description Fish ID is unavailable */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    verifyFishIdInvite: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Invite accepted. Enabled indicates whether photo recognition is available. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FishIdInviteVerification"];
                };
            };
            /** @description Invite verification is paused because of repeated incorrect codes */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Verification failed. HTTP 400 rejects an unexpected body, 403 rejects an invalid or missing invite, and 503 indicates that hosted invite access is unavailable. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    fishIdGuide: {
        parameters: {
            query?: {
                /** @description Set to 2 for legacy image metadata, 3 for salmon cards and rockfish profiles, or 4 for private photo metadata. Omit this parameter when requesting an image. */
                guide?: "2" | "3" | "4";
                /** @description An asset name from a version 4 guide entry. Requires a hosted invite. */
                image?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Fish species and identification traits, or the requested authenticated guide photo. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FishIdGuide"];
                    "application/vnd.pnw-angler.fish-id-guide.v2+json": components["schemas"]["FishIdGuideV2"];
                    "application/vnd.pnw-angler.fish-id-guide.v3+json": components["schemas"]["FishIdGuideV3"];
                    "application/vnd.pnw-angler.fish-id-guide.v4+json": components["schemas"]["FishIdGuideV4"];
                    "image/jpeg": string;
                    "image/png": string;
                    "image/webp": string;
                };
            };
            /** @description Fish ID is paused because of repeated incorrect invites */
            429: {
                headers: {
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description HTTP 400 rejects ambiguous or invalid image parameters. HTTP 403 rejects an invalid or missing invite. HTTP 404 indicates that the asset is absent. HTTP 503 indicates that the publication is unavailable. */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    fishIdentification: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Raw image bytes, up to 20 MB. Choose an image at least 32 by 32 pixels. */
        requestBody: {
            content: {
                "image/jpeg": string;
                "image/png": string;
                "image/webp": string;
            };
        };
        responses: {
            /** @description Possible species by detected fish. An empty array means there were no matches. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FishIdentification"];
                };
            };
            /** @description Upload rejected or Fishial unavailable */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    snapshot: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Dated, source-backed Washington marine regulations snapshot */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RegulationsSnapshot"];
                };
            };
            /** @description Snapshot unavailable */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    previewSnapshot: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Dated, source-backed Washington marine regulations snapshot */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RegulationsSnapshot"];
                };
            };
            /** @description Snapshot unavailable */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    marineBoundaries: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Source, map bounds and simplified marine area polygons */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MarineBoundaries"];
                };
            };
            /** @description Marine boundaries unavailable */
            default: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
}
