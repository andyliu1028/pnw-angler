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
        Error: {
            error: string;
        };
        Areas: components["schemas"]["Area"][];
        SpeciesList: components["schemas"]["Species"][];
        Alerts: components["schemas"]["Alert"][];
        /** Format: date */
        Date: string;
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
}
