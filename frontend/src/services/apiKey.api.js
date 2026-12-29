import { api } from "./api";

const path = (id) => `/projects/${id}/api-keys`;
const tags = (id) => [{ type: "ApiKey", id }];

export const apiKeyApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getApiKeys: builder.query({
      query: path,
      keepUnusedDataFor: 0,
      transformResponse: ({ data }) => data.map(({ _id, name, environment, eventTypes, expiresAt, keyPrefix, createdAt, lastUsedAt, revokedAt }) => ({
        id: _id, environment, eventTypes, expiresAt, name, prefix: keyPrefix.slice(0, 16), createdAt, lastUsedAt, revokedAt,
      })).reverse(),
      providesTags: (_, __, id) => tags(id),
    }),
    createApiKey: builder.mutation({
      // Hand the secret directly to the dialog. Never return the response or
      // its fetch metadata in the mutation action, including on parse errors.
      async queryFn({ id, reveal, ...body }, _context, _options, request) {
        const { data, error } = await request({
          url: path(id), method: "POST", body, cache: "no-store",
        });
        const secret = data?.data?.plainKey;
        if (error || typeof secret !== "string" || !secret) {
          return { error: { status: error?.status ?? "CUSTOM_ERROR", error: "Key unavailable" } };
        }
        reveal(secret);
        return { data: null };
      },
      invalidatesTags: (_, __, { id }) => tags(id),
    }),
    revokeApiKey: builder.mutation({
      query: ({ id, keyId }) => ({ url: path(id) + "/" + keyId, method: "DELETE" }),
      transformResponse: () => null,
      invalidatesTags: (_, __, { id }) => tags(id),
    }),
  }),
});
