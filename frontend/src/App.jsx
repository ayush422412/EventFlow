import { Observe, Logs, WebhookPage, Team } from "./pages/operations";
import Catalog from "./pages/catalog";
import Tester from "./pages/tester";
import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Toaster } from "react-hot-toast";
import { useGetProfileQuery } from "./features/auth/auth.api";
import { setUser } from "./features/auth/auth.slice";
import Login from "./pages/login.page";
import Register from "./pages/register.page";
import DashboardLayout from "./components/dashboard/dashboard.layout";
import ProjectDetails from "./pages/projectDetails.page";
import ApiKeys from "./pages/apiKeys.page";
import Profile from "./pages/profile.page";
import Dashboard from "./pages/dashboard.page";

function App() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const { data, error, isFetching, refetch } = useGetProfileQuery(undefined, {
    skip: Boolean(user),
    refetchOnMountOrArgChange: true,
  });

  useEffect(() => {
    if (!user && data && !error && !isFetching) {
      dispatch(setUser(data.data.user));
    }
  }, [user, data, error, isFetching, dispatch]);

  if (!user && (isFetching || !error)) {
    return <p role="status" className="p-8 text-center">Checking session…</p>;
  }

  if (!user && error.status !== 401) {
    return (
      <div role="alert" className="p-8 text-center">
        Could not check your session.{" "}
        <button className="text-indigo-700 underline" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const home = <Navigate to={user ? "/dashboard" : "/login"} replace />;
  return (
    <>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/login" element={user ? home : <Login />} />
        <Route path="/register" element={user ? home : <Register />} />
        <Route path="/dashboard" element={user ? <DashboardLayout user={user} /> : home}>
          <Route index element={<Dashboard />} />
          <Route path="projects" element={<Dashboard all />} />
          <Route path="projects/:id" element={<ProjectDetails />} />
          {Object.entries({
            apis:<Catalog/>, endpoints:<Catalog endpoints/>, docs:<Catalog docs/>,
            testing:<Tester/>, monitoring:<Observe/>, logs:<Logs/>, webhooks:<WebhookPage/>,
            team:<Team/>, "api-keys":<ApiKeys/>
          }).flatMap(([key,element])=>[key,"projects/:id/"+key].map(path=>
            <Route key={path} path={path} element={element}/>))}
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={home} />
      </Routes>
    </>
  );
}

export default App;
