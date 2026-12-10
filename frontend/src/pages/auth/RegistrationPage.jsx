import { useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import useAuth from "../../context/useAuth.js";
import Input from "../../components/Input.jsx";
import Button from "../../components/Button.jsx";
import { getErrorMessage } from "../../api/client.js";
import "./AuthPages.css";

const schema = z.object({
  name: z.string().trim().min(1, "Organization name is required").max(100),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().trim().min(1, "Phone number is required").max(20),
  password: z.string().min(8, "Use at least 8 characters"),
  logo_url: z.union([z.literal(""), z.string().url("Enter a valid logo URL")]).optional(),
  description: z.string().optional(),
});

export default function RegistrationPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { register: registerOrganization, isRegistering } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", password: "", logo_url: "", description: "" },
  });

  const submit = async (values) => {
    try {
      await registerOrganization({ ...values, logo_url: values.logo_url || null });
      toast.success("Organization created. You can now sign in.");
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to create your organization."));
    }
  };

  return (
    <div className="auth-form">
      <div className="auth-form__heading">
        <span className="eyebrow">Get started</span>
        <h1>Create your organization</h1>
        <p>Set up your EventFlow workspace to start hosting events.</p>
      </div>
      <form className="stack" onSubmit={handleSubmit(submit)} noValidate>
        <Input label="Organization name" autoComplete="organization" placeholder="Acme Events" inputProps={register("name")} error={errors.name?.message} />
        <div className="auth-form__grid">
          <Input label="Email address" type="email" autoComplete="email" placeholder="you@example.com" inputProps={register("email")} error={errors.email?.message} />
          <Input label="Phone number" type="tel" autoComplete="tel" placeholder="+1 555 0100" inputProps={register("phone")} error={errors.phone?.message} />
        </div>
        <div className="password-field">
          <Input label="Password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="At least 8 characters" inputProps={register("password")} error={errors.password?.message} />
          <button className="password-field__toggle" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
        </div>
        <Input label="Logo URL (optional)" type="url" placeholder="https://example.com/logo.png" hint="The current API accepts a URL; file upload is not available." inputProps={register("logo_url")} error={errors.logo_url?.message} />
        <Input label="Organization description (optional)" as="textarea" placeholder="Tell attendees what your organization does." inputProps={register("description")} error={errors.description?.message} />
        <Button type="submit" disabled={isRegistering}>
          {isRegistering && <LoaderCircle className="loading-spin" size={17} />}Create organization
        </Button>
      </form>
      <p className="auth-form__switch">Already have an account? <Link to="/login">Sign in</Link></p>
    </div>
  );
}
