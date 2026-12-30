
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Zap, Mail, Lock, Eye, EyeOff, 
  ChevronRight, ArrowRight, ArrowLeft, ShieldCheck, 
  Users, Briefcase, Wallet, Building2, User,
  Rocket, X, CheckCircle2, KeyRound
} from 'lucide-react';
import { UserRole, User as UserType } from '../../types/index';

interface LoginPageProps {
  onLogin: (user: UserType, token: string) => void;
  onNavigateRegister?: () => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin, onNavigateRegister }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Forgot password modal state
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetStep, setResetStep] = useState<'request' | 'reset' | 'success'>('request');
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetShowPassword, setResetShowPassword] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccessMsg, setResetSuccessMsg] = useState('');

  // Password change state
  const [isPasswordChangeRequired, setIsPasswordChangeRequired] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [tempUser, setTempUser] = useState<any>(null);

  const openForgotPassword = () => {
    setResetEmail(email || '');
    setResetToken('');
    setResetNewPassword('');
    setResetConfirmPassword('');
    setResetError('');
    setResetStep('request');
    setShowForgotPassword(true);
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    setResetError('');
    try {
      const { requestPasswordReset } = await import('../../api/client');
      const res = await requestPasswordReset(resetEmail);
      if (!res.resetToken) {
        setResetError('No account found with this email address. Please check your spelling or contact your HR administrator.');
        return;
      }
      setResetToken(res.resetToken);
      setResetStep('reset');
    } catch (err: any) {
      setResetError(err.message || 'Failed to request password reset');
    } finally {
      setResetLoading(false);
    }
  };

  const handlePerformReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    setResetError('');
    try {
      if (resetNewPassword !== resetConfirmPassword) {
        throw new Error('Passwords do not match');
      }
      if (resetNewPassword.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }
      const { resetPasswordWithToken } = await import('../../api/client');
      const res = await resetPasswordWithToken({
        token: resetToken,
        newPassword: resetNewPassword,
      });
      setResetSuccessMsg(res.message || 'Password has been successfully updated!');
      setEmail(resetEmail);
      setPassword(resetNewPassword);
      setResetStep('success');
    } catch (err: any) {
      setResetError(err.message || 'Failed to reset password');
    } finally {
      setResetLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    
    try {
      const { loginUser, changeUserPassword } = await import('../../api/client');

      if (isPasswordChangeRequired) {
        if (newPassword !== confirmPassword) {
          throw new Error('Passwords do not match');
        }
        if (newPassword.length < 6) {
          throw new Error('Password must be at least 6 characters');
        }

        // We must have tempUser if we are here, and since we need a token for changePassword,
        // wait, changePassword endpoint requires the employeeId. But our fetchWithTenant needs a token.
        // I will temporarily set the token in local storage so the change password request succeeds.
        localStorage.setItem('zenhr_token', tempUser.token);
        
        await changeUserPassword({ currentPassword: password, newPassword });
        
        // Success
        onLogin(tempUser.employee, tempUser.token);
      } else {
        const result = await loginUser({ email, password });
        
        if (!result.employee.isPasswordChanged) {
          setTempUser(result);
          setIsPasswordChangeRequired(true);
        } else {
          onLogin(result.employee, result.token);
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred');
      if (isPasswordChangeRequired) {
        localStorage.removeItem('zenhr_token'); // Clean up on fail
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4">
      <div className="mb-6 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <Zap size={16} fill="currentColor" />
        </span>
        <span className="text-xl font-semibold text-slate-900">ZenHR</span>
      </div>

      <div className="card w-full max-w-sm p-6">
          <h1 className="mb-6 text-xl font-semibold text-slate-900">
            {isPasswordChangeRequired ? 'Choose a new password' : 'Sign in'}
          </h1>

          <form onSubmit={handleLogin} className="space-y-6">


            {errorMsg && (
              <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
                {errorMsg}
              </div>
            )}

            {!isPasswordChangeRequired ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="label">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                    <input 
                      type="email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="field pl-12"
                      placeholder="name@company.com"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                     <label className="label">Password</label>
                     <button 
                       type="button" 
                       onClick={openForgotPassword}
                       className="btn-link"
                     >
                       Forgot?
                     </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                    <input 
                      type={showPassword ? "text" : "password"} 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="field pl-12 pr-12"
                      placeholder="••••••••"
                      required
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="Show or hide password"
                      className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:text-slate-900"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">For security reasons, please change your temporary password before continuing.</p>
                </div>
                <div className="space-y-1">
                  <label className="label">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                    <input 
                      type={showPassword ? "text" : "password"} 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="field pl-12 pr-12"
                      placeholder="New password"
                      required
                      minLength={6}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="label">Confirm New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                    <input 
                      type={showPassword ? "text" : "password"} 
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="field pl-12 pr-12"
                      placeholder="Confirm new password"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
               <input type="checkbox" id="remember" className="h-4 w-4" />
               <label htmlFor="remember" className="cursor-pointer text-sm text-slate-600">Stay logged in for 30 days</label>
            </div>

            <button 
              type="submit"
              disabled={isLoading}
              className="btn btn-primary w-full"
            >
              {isLoading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"></div>
              ) : (
                <>{isPasswordChangeRequired ? 'Update Password' : 'Sign in'}</>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              New organization? <button type="button" onClick={onNavigateRegister} className="btn-link">Start your free trial</button>
            </p>
          </div>
      </div>

      {/* Forgot Password Modal (End-to-End) */}
      {showForgotPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setShowForgotPassword(false)}
              aria-label="Close"
              className="btn btn-ghost btn-icon absolute right-4 top-4"
            >
              <X size={16} />
            </button>

            {/* STEP 1: Request Reset Token */}
            {resetStep === 'request' && (
              <div>
                <h3 className="mb-2 text-xl font-semibold text-slate-900">Reset your password</h3>
                <p className="text-sm text-slate-500 mb-6">
                  Enter your work email address. We will verify your account and generate a secure password reset token.
                </p>

                {resetError && (
                  <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
                    {resetError}
                  </div>
                )}

                <form onSubmit={handleRequestReset} className="space-y-4">
                  <div className="space-y-1">
                    <label className="label">Work Email</label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                      <input
                        type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="employee@company.com"
                        className="field pl-12"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={resetLoading || !resetEmail}
                    className="btn btn-primary w-full"
                  >
                    {resetLoading ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>Generate Reset Token</>
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* STEP 2: Set New Password */}
            {resetStep === 'reset' && (
              <div>
                <h3 className="mb-2 text-xl font-semibold text-slate-900">Create New Password</h3>
                <p className="mb-6 text-sm text-slate-500">
                  Resetting credentials for <span className="font-medium text-slate-900">{resetEmail}</span>
                </p>

                {resetError && (
                  <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
                    {resetError}
                  </div>
                )}

                <form onSubmit={handlePerformReset} className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="label">Reset Token</label>
                      <span className="text-xs text-emerald-700">Token attached</span>
                    </div>
                    <input
                      type="text"
                      required
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="Paste reset token"
                      className="field font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="label">New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                      <input
                        type={resetShowPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        placeholder="•••••••• (min 6 characters)"
                        className="field pl-12 pr-12"
                      />
                      <button
                        type="button"
                        onClick={() => setResetShowPassword(!resetShowPassword)}
                        aria-label="Show or hide password"
                      className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:text-slate-900"
                      >
                        {resetShowPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="label">Confirm New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                      <input
                        type={resetShowPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={resetConfirmPassword}
                        onChange={(e) => setResetConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="field pl-12 pr-12"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={resetLoading || !resetNewPassword || !resetConfirmPassword}
                    className="btn btn-primary w-full"
                  >
                    {resetLoading ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>Update Password</>
                    )}
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => { setResetStep('request'); setResetError(''); }}
                      className="btn-link"
                    >
                      <ArrowLeft size={16} /> Back to email input
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 3: Success Confirmation */}
            {resetStep === 'success' && (
              <div className="text-center py-4">
                <h3 className="mb-2 text-xl font-semibold text-slate-900">Password Updated!</h3>
                <p className="text-sm text-slate-500 mb-6">
                  {resetSuccessMsg || 'Your password has been successfully reset in the system. The sign-in form has been pre-filled with your new credentials.'}
                </p>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(false)}
                  className="btn btn-primary w-full"
                >
                  Return to Sign In
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default LoginPage;
