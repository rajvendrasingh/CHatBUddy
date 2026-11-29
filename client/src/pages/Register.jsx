import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, MessageSquare, User, Mail, Lock, AtSign } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import GoogleSignInButton from '../components/auth/GoogleSignInButton.jsx';
import toast from 'react-hot-toast';

const schema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers and underscores'),
  displayName: z
    .string()
    .min(2, 'Display name must be at least 2 characters')
    .max(50, 'Display name must be at most 50 characters'),
  email: z.string().email('Please enter a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Must contain uppercase, lowercase and number'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

const InputField = ({ register, name, label, type = 'text', icon: Icon, error, showToggle, onToggle, showPass }) => (
  <div>
    <label className="block text-xs text-text-secondary mb-1.5">{label}</label>
    <div className="relative">
      {Icon && <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />}
      <input
        {...register(name)}
        type={showToggle ? (showPass ? 'text' : 'password') : type}
        className={`input-field ${Icon ? 'pl-10' : 'pl-4'} ${showToggle ? 'pr-10' : 'pr-4'} ${error ? 'border-red-500' : ''}`}
        placeholder={label}
      />
      {showToggle && (
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
        >
          {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      )}
    </div>
    {error && <p className="text-red-400 text-xs mt-1">{error.message}</p>}
  </div>
);

const Register = () => {
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { register: authRegister, googleSignIn } = useAuth();
  const navigate = useNavigate();
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values) => {
    try {
      await authRegister({
        username: values.username,
        displayName: values.displayName,
        email: values.email,
        password: values.password,
      });
      toast.success('Account created! Welcome to ChatBuddy 🎉');
      navigate('/chat');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    }
  };

  const onGoogleSuccess = async (credential) => {
    setIsGoogleSubmitting(true);
    try {
      await googleSignIn(credential);
      toast.success('Account ready! Welcome to ChatBuddy 🎉');
      navigate('/chat');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-brand-primary rounded-2xl flex items-center justify-center mb-3 shadow-lg">
            <MessageSquare size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary">ChatBuddy</h1>
          <p className="text-text-secondary text-sm mt-1">Create your account</p>
        </div>

        <div className="bg-dark-panel/50 backdrop-blur border border-dark-border rounded-2xl p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <InputField register={register} name="displayName" label="Display Name" icon={User} error={errors.displayName} />
            <InputField register={register} name="username" label="Username" icon={AtSign} error={errors.username} />
            <InputField register={register} name="email" label="Email" type="email" icon={Mail} error={errors.email} />
            <InputField
              register={register} name="password" label="Password" icon={Lock}
              error={errors.password} showToggle onToggle={() => setShowPass((p) => !p)} showPass={showPass}
            />
            <InputField
              register={register} name="confirmPassword" label="Confirm Password" icon={Lock}
              error={errors.confirmPassword} showToggle onToggle={() => setShowConfirm((p) => !p)} showPass={showConfirm}
            />

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full mt-2">
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-text-secondary">
            <div className="h-px flex-1 bg-dark-border" />
            <span>or sign up with</span>
            <div className="h-px flex-1 bg-dark-border" />
          </div>
          <div className="flex justify-center">
            <GoogleSignInButton
              onSuccess={onGoogleSuccess}
              onError={(error) => toast.error(error.message)}
              disabled={isSubmitting || isGoogleSubmitting}
            />
          </div>

          <p className="text-center text-text-secondary text-sm mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-primary hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
