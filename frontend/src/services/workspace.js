import { api } from "./api";
export const workspace = api.enhanceEndpoints({addTagTypes:["Catalog"]}).injectEndpoints({
  endpoints: b=>({
    catalog:b.query({query:()=>"/workspace", providesTags:["Catalog",{type:"Project",id:"LIST"}]}),
    members:b.query({query:id=>"/workspace/"+id+"/members", providesTags:["Catalog"]}),
    activity:b.query({
      query:({id,range,start,end})=>{
        const to=range==="custom"?new Date(end+"T23:59:59.999"):new Date();
        const from=range==="custom"?new Date(start+"T00:00"):new Date(+to-Number(range)*60000);
        return {url:"/workspace/"+id+"/activity",params:{from:from.toISOString(),to:to.toISOString()}};
      },providesTags:["Monitoring"]
    }),
    send:b.mutation({
      query:({path,method,body})=>({url:"/workspace/"+path,method,body}),
      invalidatesTags:(_,error,arg)=>error?[]:arg.path.endsWith("/tests")?["Monitoring"]:["Catalog"]
    }),
    health:b.query({query:()=>"/health"}),
    eventDetail:b.query({query:({id,event})=>"/projects/"+id+"/events/"+event,keepUnusedDataFor:0})
  })
});
