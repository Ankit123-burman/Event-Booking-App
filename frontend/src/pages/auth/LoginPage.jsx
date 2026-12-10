import { useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import useAuth from "../../context/useAuth.js";
import Input from "../../components/Input.jsx";
import Button from "../../components/Button.jsx";
import { getErrorMessage } from "../../api/client.js";
import "./AuthPages.css";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoggingIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) });

  const submit = async (values) => {
    try {
      await login(values);
      toast.success("Welcome back.");
      navigate(location.state?.from || "/dashboard", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to sign in."));
    }
  };

  return (
    <div className="auth-form">
      <div className="auth-form__heading">
        <span className="eyebrow">Organizer workspace</span>
        <h1>Welcome back</h1>
        <p>Sign in to manage your events and registrations.</p>
      </div>
      <form className="stack" onSubmit={handleSubmit(submit)} noValidate>
        <Input label="Email address" type="email" autoComplete="email" placeholder="you@organization.com" inputProps={register("email")} error={errors.email?.message} />
        <div className="password-field">
          <Input label="Password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" inputProps={register("password")} error={errors.password?.message} />
          <button className="password-field__toggle" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
        </div>
        <Button type="submit" className="auth-form__submit" disabled={isLoggingIn}>
          {isLoggingIn && <LoaderCircle className="loading-spin" size={17} />}Sign in
        </Button>
      </form>
      <p className="auth-form__switch">New to EventFlow? <Link to="/register">Create an organization</Link></p>
    </div>
  );
}
