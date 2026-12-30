export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Potomac Heights Lost and Found API',
    version: '0.1.0',
    description:
      'API foundation. Only health and locations are implemented. All PLANNED operations return 501 and do not mutate data. Staff authentication is not implemented. Swagger UI stores no credentials. Photo uploads and all product writes are future work.',
  },
  servers: [
    {
      url: '/',
      description: 'Current origin (Worker or Vite proxy)',
    },
  ],
  tags: [
    {
      name: 'System',
    },
    {
      name: 'Public',
    },
    {
      name: 'Staff',
    },
  ],
  paths: {
    '/api/health': {
      get: {
        summary: 'Health check',
        operationId: 'get__api_health',
        tags: ['System'],
        description: 'Implemented and available for testing.',
        'x-implementation-status': 'implemented',
        responses: {
          '200': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: {
                      type: 'string',
                      enum: ['ok'],
                    },
                  },
                  required: ['status'],
                  additionalProperties: false,
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/locations': {
      get: {
        summary: 'List active locations',
        operationId: 'get__api_v1_locations',
        tags: ['Public'],
        description: 'Implemented and available for testing.',
        'x-implementation-status': 'implemented',
        responses: {
          '200': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: {
                      type: 'array',
                      items: {
                        $ref: '#/components/schemas/Location',
                      },
                    },
                  },
                  required: ['items'],
                  additionalProperties: false,
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '503': {
            description: 'Database unavailable or migration not applied',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/posts': {
      get: {
        summary: 'Browse public posts [PLANNED]',
        operationId: 'get__api_v1_posts',
        tags: ['Public'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '200': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: {
                      type: 'array',
                      items: {
                        $ref: '#/components/schemas/Post',
                      },
                    },
                    nextCursor: {
                      type: 'string',
                      nullable: true,
                    },
                  },
                  required: ['items', 'nextCursor'],
                  additionalProperties: false,
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        parameters: [
          {
            name: 'kind',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['lost', 'found'],
            },
          },
          {
            name: 'location',
            in: 'query',
            schema: {
              type: 'string',
            },
          },
          {
            name: 'q',
            in: 'query',
            schema: {
              type: 'string',
              maxLength: 100,
            },
          },
          {
            name: 'state',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['unresolved', 'resolved'],
              default: 'unresolved',
            },
          },
          {
            name: 'cursor',
            in: 'query',
            schema: {
              type: 'string',
            },
          },
          {
            name: 'limit',
            in: 'query',
            schema: {
              type: 'integer',
              minimum: 1,
              maximum: 50,
              default: 20,
            },
          },
        ],
      },
      post: {
        summary: 'Publish a post [PLANNED]',
        operationId: 'post__api_v1_posts',
        tags: ['Public'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '201': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Post',
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '400': {
            description: 'Invalid input',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '413': {
            description: 'Photo or request too large',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '415': {
            description: 'Unsupported image format',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        parameters: [
          {
            name: 'Idempotency-Key',
            in: 'header',
            required: true,
            schema: {
              type: 'string',
              minLength: 16,
              maxLength: 128,
            },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                $ref: '#/components/schemas/CreatePost',
              },
            },
          },
        },
      },
    },
    '/api/v1/posts/{id}': {
      get: {
        summary: 'Read a public post [PLANNED]',
        operationId: 'get__api_v1_posts_id',
        tags: ['Public'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '200': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Post',
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
      },
    },
    '/api/v1/posts/{id}/photo': {
      get: {
        summary: 'Read a visible photo [PLANNED]',
        operationId: 'get__api_v1_posts_id_photo',
        tags: ['Public'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '200': {
            description: 'Validated image bytes',
            content: {
              'image/jpeg': {
                schema: {
                  type: 'string',
                  format: 'binary',
                },
              },
              'image/png': {
                schema: {
                  type: 'string',
                  format: 'binary',
                },
              },
              'image/webp': {
                schema: {
                  type: 'string',
                  format: 'binary',
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
      },
    },
    '/api/v1/posts/{id}/responses': {
      post: {
        summary: 'Submit a claim or finder response [PLANNED]',
        operationId: 'post__api_v1_posts_id_responses',
        tags: ['Public'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '201': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    id: {
                      type: 'string',
                    },
                  },
                  required: ['id'],
                  additionalProperties: false,
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '400': {
            description: 'Invalid input',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/CreateResponse',
              },
            },
          },
        },
      },
    },
    '/api/v1/admin/login': {
      post: {
        summary: 'Sign in with shared credentials [PLANNED]',
        operationId: 'post__api_v1_admin_login',
        tags: ['Staff'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '200': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Session',
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '400': {
            description: 'Invalid input',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Login',
              },
            },
          },
        },
      },
    },
    '/api/v1/admin/logout': {
      post: {
        summary: 'End the admin session [PLANNED]',
        operationId: 'post__api_v1_admin_logout',
        tags: ['Staff'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '204': {
            description: 'Success',
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Not authenticated',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '403': {
            description: 'Invalid origin or CSRF token',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        security: [
          {
            adminSession: [],
          },
        ],
        parameters: [
          {
            name: 'X-CSRF-Token',
            in: 'header',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
      },
    },
    '/api/v1/admin/session': {
      get: {
        summary: 'Read the current admin session [PLANNED]',
        operationId: 'get__api_v1_admin_session',
        tags: ['Staff'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '200': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Session',
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Not authenticated',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        security: [
          {
            adminSession: [],
          },
        ],
      },
    },
    '/api/v1/admin/posts': {
      get: {
        summary: 'Browse staff posts [PLANNED]',
        operationId: 'get__api_v1_admin_posts',
        tags: ['Staff'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '200': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: {
                      type: 'array',
                      items: {
                        $ref: '#/components/schemas/StaffPost',
                      },
                    },
                    nextCursor: {
                      type: 'string',
                      nullable: true,
                    },
                  },
                  required: ['items', 'nextCursor'],
                  additionalProperties: false,
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Not authenticated',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        parameters: [
          {
            name: 'kind',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['lost', 'found'],
            },
          },
          {
            name: 'location',
            in: 'query',
            schema: {
              type: 'string',
            },
          },
          {
            name: 'q',
            in: 'query',
            schema: {
              type: 'string',
              maxLength: 100,
            },
          },
          {
            name: 'state',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['unresolved', 'resolved'],
              default: 'unresolved',
            },
          },
          {
            name: 'cursor',
            in: 'query',
            schema: {
              type: 'string',
            },
          },
          {
            name: 'limit',
            in: 'query',
            schema: {
              type: 'integer',
              minimum: 1,
              maximum: 50,
              default: 20,
            },
          },
        ],
        security: [
          {
            adminSession: [],
          },
        ],
      },
    },
    '/api/v1/admin/posts/{id}': {
      get: {
        summary: 'Read private post and responses [PLANNED]',
        operationId: 'get__api_v1_admin_posts_id',
        tags: ['Staff'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '200': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/StaffPost',
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Not authenticated',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
        security: [
          {
            adminSession: [],
          },
        ],
      },
      patch: {
        summary: 'Correct or close a post [PLANNED]',
        operationId: 'patch__api_v1_admin_posts_id',
        tags: ['Staff'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '200': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/StaffPost',
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '400': {
            description: 'Invalid input',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Not authenticated',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '403': {
            description: 'Invalid origin or CSRF token',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
          },
          {
            name: 'X-CSRF-Token',
            in: 'header',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/UpdatePost',
              },
            },
          },
        },
        security: [
          {
            adminSession: [],
          },
        ],
      },
    },
    '/api/v1/admin/posts/{id}/photo': {
      delete: {
        summary: 'Remove a photo [PLANNED]',
        operationId: 'delete__api_v1_admin_posts_id_photo',
        tags: ['Staff'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '204': {
            description: 'Success',
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Not authenticated',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '403': {
            description: 'Invalid origin or CSRF token',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
          },
          {
            name: 'X-CSRF-Token',
            in: 'header',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
        security: [
          {
            adminSession: [],
          },
        ],
      },
    },
    '/api/v1/admin/posts/{id}/hide': {
      post: {
        summary: 'Take down a post [PLANNED]',
        operationId: 'post__api_v1_admin_posts_id_hide',
        tags: ['Staff'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '204': {
            description: 'Success',
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Not authenticated',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '403': {
            description: 'Invalid origin or CSRF token',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
          },
          {
            name: 'X-CSRF-Token',
            in: 'header',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
        security: [
          {
            adminSession: [],
          },
        ],
      },
    },
    '/api/v1/admin/semesters/reset': {
      post: {
        summary: 'Reset the semester [PLANNED]',
        operationId: 'post__api_v1_admin_semesters_reset',
        tags: ['Staff'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '202': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ResetJob',
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '400': {
            description: 'Invalid input',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Not authenticated',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '403': {
            description: 'Invalid origin or CSRF token',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Reset',
              },
            },
          },
        },
        security: [
          {
            adminSession: [],
          },
        ],
        parameters: [
          {
            name: 'X-CSRF-Token',
            in: 'header',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
      },
    },
    '/api/v1/admin/semesters/reset/{id}': {
      get: {
        summary: 'Read reset progress [PLANNED]',
        operationId: 'get__api_v1_admin_semesters_reset_id',
        tags: ['Staff'],
        description:
          'Contract only. This endpoint currently returns 501 NOT_IMPLEMENTED and performs no action.',
        'x-implementation-status': 'planned',
        responses: {
          '200': {
            description: 'Success',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ResetJob',
                },
              },
            },
          },
          '500': {
            description: 'Unexpected server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '501': {
            description: 'Not implemented yet',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Not authenticated',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Resource unavailable',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '409': {
            description: 'State or idempotency conflict',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
        security: [
          {
            adminSession: [],
          },
        ],
      },
    },
  },
  components: {
    securitySchemes: {
      adminSession: {
        type: 'apiKey',
        in: 'cookie',
        name: 'admin_session',
        description:
          'Future HttpOnly session cookie set by login; do not paste credentials into this field.',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          code: {
            type: 'string',
          },
          message: {
            type: 'string',
          },
          requestId: {
            type: 'string',
          },
        },
        required: ['code', 'message', 'requestId'],
        additionalProperties: false,
      },
      Location: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
          },
          slug: {
            type: 'string',
          },
          label: {
            type: 'string',
          },
          roomNumber: {
            type: 'string',
            nullable: true,
          },
        },
        required: ['id', 'slug', 'label', 'roomNumber'],
        additionalProperties: false,
      },
      Post: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
          },
          kind: {
            type: 'string',
            enum: ['lost', 'found'],
          },
          itemType: {
            type: 'string',
          },
          description: {
            type: 'string',
            nullable: true,
          },
          location: {
            allOf: [
              {
                $ref: '#/components/schemas/Location',
              },
            ],
            nullable: true,
          },
          eventDate: {
            type: 'string',
            format: 'date',
            nullable: true,
          },
          state: {
            type: 'string',
            enum: ['posted', 'received', 'resolved'],
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
          },
          photoUrl: {
            type: 'string',
            nullable: true,
          },
        },
        required: ['id', 'kind', 'itemType', 'state', 'createdAt'],
        additionalProperties: false,
      },
      CreatePost: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            enum: ['lost', 'found'],
          },
          itemType: {
            type: 'string',
            minLength: 1,
            maxLength: 80,
          },
          description: {
            type: 'string',
            maxLength: 2000,
          },
          locationId: {
            type: 'string',
            description: 'Required for found posts; optional for lost posts.',
          },
          eventDate: {
            type: 'string',
            format: 'date',
            description: 'Cannot be in the future.',
          },
          email: {
            type: 'string',
            format: 'email',
            maxLength: 254,
            description:
              'Exact gmu.edu domain, case-insensitive. Unverified contact only.',
          },
          photo: {
            type: 'string',
            format: 'binary',
            description:
              'Optional JPEG/PNG/WebP; max 10,000,000 bytes and 20 megapixels. No animated files.',
          },
        },
        required: ['kind', 'itemType', 'email'],
        additionalProperties: false,
      },
      CreateResponse: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            enum: ['claim', 'finder_response'],
          },
          email: {
            type: 'string',
            format: 'email',
            description: 'Exact gmu.edu domain.',
          },
          privateDetail: {
            type: 'string',
            maxLength: 2000,
          },
        },
        required: ['kind', 'email'],
        additionalProperties: false,
      },
      Response: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
          },
          kind: {
            type: 'string',
            enum: ['claim', 'finder_response'],
          },
          email: {
            type: 'string',
          },
          privateDetail: {
            type: 'string',
            nullable: true,
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
          },
        },
        required: ['id', 'kind', 'email', 'createdAt'],
        additionalProperties: false,
      },
      StaffPost: {
        type: 'object',
        properties: {
          post: {
            $ref: '#/components/schemas/Post',
          },
          reporterEmail: {
            type: 'string',
          },
          hiddenAt: {
            type: 'string',
            nullable: true,
          },
          responses: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/Response',
            },
          },
        },
        required: ['post', 'reporterEmail', 'responses'],
        additionalProperties: false,
      },
      Login: {
        type: 'object',
        properties: {
          username: {
            type: 'string',
          },
          password: {
            type: 'string',
            format: 'password',
          },
        },
        required: ['username', 'password'],
        additionalProperties: false,
      },
      Session: {
        type: 'object',
        properties: {
          authenticated: {
            type: 'boolean',
          },
          expiresAt: {
            type: 'string',
            format: 'date-time',
          },
          csrfToken: {
            type: 'string',
          },
        },
        required: ['authenticated', 'expiresAt', 'csrfToken'],
        additionalProperties: false,
      },
      UpdatePost: {
        type: 'object',
        minProperties: 1,
        additionalProperties: false,
        properties: {
          itemType: {
            type: 'string',
            minLength: 1,
            maxLength: 80,
          },
          description: {
            type: 'string',
            maxLength: 2000,
          },
          locationId: {
            type: 'string',
            nullable: true,
          },
          state: {
            type: 'string',
            enum: ['received', 'resolved'],
          },
        },
      },
      Reset: {
        type: 'object',
        properties: {
          semesterId: {
            type: 'string',
          },
          confirmation: {
            type: 'string',
            enum: ['RESET SEMESTER'],
          },
          nextSemesterLabel: {
            type: 'string',
            minLength: 1,
            maxLength: 100,
          },
        },
        required: ['semesterId', 'confirmation', 'nextSemesterLabel'],
        additionalProperties: false,
      },
      ResetJob: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
          },
          status: {
            type: 'string',
            enum: ['pending', 'running', 'completed', 'failed'],
          },
        },
        required: ['id', 'status'],
        additionalProperties: false,
      },
    },
  },
} as const;
