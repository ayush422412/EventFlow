import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-hot-toast";
import { useUpdateProfileMutation } from "../features/auth/auth.api";
import { setUser } from "../features/auth/auth.slice";

export default function Profile() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const [update, { error, isLoading }] = useUpdateProfileMutation();

  async function save(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = fields.get("name").trim();
    const email = fields.get("email").trim().toLowerCase();
    if (!name) return toast.error("Enter your name");
    if (name === user.name && email === user.email) return toast("No changes to save");
    const result = await update({ name, email });
    if (result.error) return;
    dispatch(setUser(result.data.data.user));
    toast.success("Profile updated");
  }

  return (
    <section className="max-w-xl">
      <h1 className="mb-6 text-3xl font-bold">Profile</h1>
      <form key={user.name + user.email} className="panel space-y-5" onSubmit={save}>
        <label className="block text-sm font-medium">Full name
          <input className="field" name="name" autoComplete="name" defaultValue={user.name} maxLength={80} required />
        </label>
        <label className="block text-sm font-medium">Email address
          <input className="field" name="email" type="email" autoComplete="email" defaultValue={user.email} required />
        </label>
        {error && <p role="alert" className="text-red-700">{error.data?.message || "Could not update profile."}</p>}
        <button className="primary" disabled={isLoading}>{isLoading ? "Saving…" : "Save changes"}</button>
      </form>
    </section>
  );
}
