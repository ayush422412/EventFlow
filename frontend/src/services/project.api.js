import { api } from "./api";

export const projectApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProjects: builder.query({
      query: () => "/projects",
      transformResponse: (response) => response.data,
      providesTags: [{ type: "Project", id: "LIST" }],
    }),
    createProject: builder.mutation({
      query: (body) => ({ url: "/projects", method: "POST", body }),
      invalidatesTags: [{ type: "Project", id: "LIST" }],
    }),
    getProject: builder.query({
      query: (id) => "/projects/" + id,
      keepUnusedDataFor: 0,
      transformResponse: (response) => response.data,
      providesTags: (_, __, id) => [{ type: "Project", id }],
    }),
    updateProject: builder.mutation({
      query: ({ id, ...body }) => ({ url: "/projects/" + id, method: "PATCH", body }),
      invalidatesTags: (_, error, { id }) => error ? [] : [
        { type: "Project", id }, { type: "Project", id: "LIST" },
      ],
    }),
    deleteProject: builder.mutation({
      query: (id) => ({ url: "/projects/" + id, method: "DELETE" }),
      invalidatesTags: [{ type: "Project", id: "LIST" }],
    }),
  }),
});
