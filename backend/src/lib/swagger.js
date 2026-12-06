import { ENV } from "./env.js";

const port = ENV.PORT || 3000;

export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Talent IQ API",
    version: "1.0.0",
    description:
      "REST API for Talent IQ collaborative coding interview platform (health, Clerk-authenticated sessions, and Stream chat/video tokens).",
  },
  servers: [
    {
      url: "/",
      description: "Current server",
    },
    {
      url: `http://localhost:${port}`,
      description: "Local development server",
    },
  ],
  tags: [
    { name: "Health", description: "Service and database health checks" },
    { name: "Chat", description: "Stream Chat & Video token generation" },
    { name: "Sessions", description: "1-on-1 coding interview session management" },
  ],
  components: {
    securitySchemes: {
      ClerkAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Clerk session JWT (or Clerk browser session cookie)",
      },
    },
    schemas: {
      UserSummary: {
        type: "object",
        properties: {
          _id: { type: "string", example: "67530abc1234567890abcdef" },
          name: { type: "string", example: "Jane Doe" },
          email: { type: "string", format: "email", example: "jane@example.com" },
          profileImage: { type: "string", example: "https://img.clerk.com/..." },
          clerkId: { type: "string", example: "user_2abc123" },
        },
      },
      Session: {
        type: "object",
        properties: {
          _id: { type: "string", example: "67530def1234567890abcdef" },
          problem: { type: "string", example: "Two Sum" },
          difficulty: { type: "string", enum: ["easy", "medium", "hard"] },
          host: {
            oneOf: [{ type: "string" }, { $ref: "#/components/schemas/UserSummary" }],
          },
          participant: {
            nullable: true,
            oneOf: [{ type: "string" }, { $ref: "#/components/schemas/UserSummary" }],
          },
          status: { type: "string", enum: ["active", "completed"] },
          callId: { type: "string", example: "session_1733480000000_x9k2a" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      HealthResponse: {
        type: "object",
        properties: {
          msg: { type: "string", example: "api is up and running" },
          status: { type: "string", enum: ["ok", "degraded"] },
          database: { type: "string", enum: ["disconnected", "connected", "connecting", "disconnecting"] },
          uptimeSeconds: { type: "number", example: 42.5 },
          timestamp: { type: "string", format: "date-time" },
        },
      },
      ErrorMessage: {
        type: "object",
        properties: {
          message: { type: "string", example: "Internal Server Error" },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Check API and database health",
        responses: {
          200: {
            description: "API and MongoDB are healthy",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
              },
            },
          },
          503: {
            description: "API is running but MongoDB is not connected",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
              },
            },
          },
        },
      },
    },
    "/api/health": {
      get: {
        tags: ["Health"],
        summary: "Alias for /health",
        responses: {
          200: {
            description: "API and MongoDB are healthy",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
              },
            },
          },
          503: {
            description: "API is running but MongoDB is not connected",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
              },
            },
          },
        },
      },
    },
    "/api/chat/token": {
      get: {
        tags: ["Chat"],
        summary: "Get Stream Chat & Video token for the signed-in user",
        security: [{ ClerkAuth: [] }],
        responses: {
          200: {
            description: "Stream token and user profile details",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    token: { type: "string" },
                    userId: { type: "string" },
                    userName: { type: "string" },
                    userImage: { type: "string" },
                  },
                },
              },
            },
          },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/sessions": {
      post: {
        tags: ["Sessions"],
        summary: "Create a new interview session",
        security: [{ ClerkAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["problem", "difficulty"],
                properties: {
                  problem: { type: "string", example: "Two Sum" },
                  difficulty: { type: "string", enum: ["easy", "medium", "hard"], example: "easy" },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: "Session created",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { session: { $ref: "#/components/schemas/Session" } },
                },
              },
            },
          },
          400: {
            description: "Missing problem or difficulty",
            content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } },
          },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/sessions/active": {
      get: {
        tags: ["Sessions"],
        summary: "List up to 20 active sessions",
        security: [{ ClerkAuth: [] }],
        responses: {
          200: {
            description: "List of active sessions",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    sessions: { type: "array", items: { $ref: "#/components/schemas/Session" } },
                  },
                },
              },
            },
          },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/sessions/my-recent": {
      get: {
        tags: ["Sessions"],
        summary: "List up to 20 completed sessions where the user was host or participant",
        security: [{ ClerkAuth: [] }],
        responses: {
          200: {
            description: "List of completed sessions",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    sessions: { type: "array", items: { $ref: "#/components/schemas/Session" } },
                  },
                },
              },
            },
          },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/sessions/{id}": {
      get: {
        tags: ["Sessions"],
        summary: "Get session details by ID",
        security: [{ ClerkAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Session ID" },
        ],
        responses: {
          200: {
            description: "Session found",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { session: { $ref: "#/components/schemas/Session" } },
                },
              },
            },
          },
          404: {
            description: "Session not found",
            content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } },
          },
        },
      },
    },
    "/api/sessions/{id}/join": {
      post: {
        tags: ["Sessions"],
        summary: "Join an active session as participant",
        security: [{ ClerkAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Session ID" },
        ],
        responses: {
          200: {
            description: "Joined session",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { session: { $ref: "#/components/schemas/Session" } },
                },
              },
            },
          },
          400: {
            description: "Completed session or host cannot join own session",
            content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorMessage" } } },
          },
          404: { description: "Session not found" },
          409: { description: "Session is full" },
        },
      },
    },
    "/api/sessions/{id}/end": {
      post: {
        tags: ["Sessions"],
        summary: "End an active session (host only)",
        security: [{ ClerkAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Session ID" },
        ],
        responses: {
          200: {
            description: "Session ended",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    session: { $ref: "#/components/schemas/Session" },
                    message: { type: "string", example: "Session ended successfully" },
                  },
                },
              },
            },
          },
          400: { description: "Session is already completed" },
          403: { description: "Only the host can end the session" },
          404: { description: "Session not found" },
        },
      },
    },
  },
};
