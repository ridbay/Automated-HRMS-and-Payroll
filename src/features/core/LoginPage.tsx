
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, X } from 'lucide-react';
import { User as UserType } from '../../types/index';
import AuthLayout from './AuthLayout';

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
  const [resetStep, setResetStep] = useState<'request' | 'sent' | 'reset' | 'success'>('request');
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

  // Opened from the emailed link. The token leaves the address bar at once.
  useEffect(() => {
    const openResetLink = () => {
      const token = window.location.hash.match(/^#reset=(.+)$/)?.[1];
      if (!token) return;
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      setResetToken(token);
      setResetError('');
      setResetStep('reset');
      setShowForgotPassword(true);
    };
    openResetLink();
    window.addEventListener('hashchange', openResetLink);
    return () => window.removeEventListener('hashchange', openResetLink);
  }, []);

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
      await requestPasswordReset(resetEmail);
      setResetStep('sent');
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
      setEmail(res.email || resetEmail);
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
    <>
      <AuthLayout
        title={isPasswordChangeRequired ? 'Choose a new password' : 'Sign in'}
        description={isPasswordChangeRequired ? undefined : 'Use the work email your company registered.'}
        footer={
          <>
            New organization?{' '}
            <button type="button" onClick={onNavigateRegister} className="btn-link">Start your free trial</button>
          </>
        }
      >
          <form onSubmit={handleLogin} className="space-y-6">
            {errorMsg && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {errorMsg}
              </div>
            )}

            {!isPasswordChangeRequired ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <label htmlFor="login-email" className="label">Email Address</label>
                  <div className="relative">
                    <input id="login-email" type="email"
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="field"
                      placeholder="name@company.com"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                     <label htmlFor="login-password" className="label">Password</label>
                     <button 
                       type="button" 
                       onClick={openForgotPassword}
                       className="btn-link"
                     >
                       Forgot?
                     </button>
                  </div>
                  <div className="relative">
                    <input id="login-password" type={showPassword ? "text" : "password"} 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="field pr-12"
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
                  <label htmlFor="new-password" className="label">New Password</label>
                  <div className="relative">
                    <input id="new-password" type={showPassword ? "text" : "password"} 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="field pr-12"
                      placeholder="New password"
                      required
                      minLength={6}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label htmlFor="confirm-password" className="label">Confirm New Password</label>
                  <div className="relative">
                    <input id="confirm-password" type={showPassword ? "text" : "password"} 
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="field pr-12"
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
      </AuthLayout>

      {/* Forgot Password Modal (End-to-End) */}
      {showForgotPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center scrim p-4">
          <div role="dialog" aria-modal="true" aria-label="Reset your password" className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setShowForgotPassword(false)}
              aria-label="Close"
              className="btn btn-ghost btn-icon absolute right-4 top-4"
            >
              <X size={16} />
            </button>

            {/* STEP 1: Request a link */}
            {resetStep === 'request' && (
              <div>
                <h3 className="mb-2 text-xl font-semibold text-slate-900">Reset your password</h3>
                <p className="text-sm text-slate-500 mb-6">
                  Enter your work email and we'll send you a link to choose a new password.
                </p>

                {resetError && (
                  <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {resetError}
                  </div>
                )}

                <form onSubmit={handleRequestReset} className="space-y-4">
                  <div className="space-y-1">
                    <label htmlFor="reset-email" className="label">Work Email</label>
                    <div className="relative">
                      <input id="reset-email" type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="employee@company.com"
                        className="field"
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
                      <>Send reset link</>
                    )}
                  </button>
                </form>
              </div>
            )}

            {resetStep === 'sent' && (
              <div role="status">
                <h3 className="mb-2 text-xl font-semibold text-slate-900">Check your email</h3>
                <p className="mb-6 text-sm text-slate-500">
                  If an account uses <span className="font-medium text-slate-900">{resetEmail}</span>, a reset link is on its way. It expires in 15 minutes. If nothing arrives, check your spam folder or ask your HR administrator.
                </p>
                <button type="button" onClick={() => setResetStep('request')} className="btn btn-secondary w-full">
                  Use a different email
                </button>
              </div>
            )}

            {/* STEP 2: Set New Password */}
            {resetStep === 'reset' && (
              <div>
                <h3 className="mb-2 text-xl font-semibold text-slate-900">Create New Password</h3>
                <p className="mb-6 text-sm text-slate-500">Use at least 6 characters.</p>

                {resetError && (
                  <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {resetError}
                  </div>
                )}

                <form onSubmit={handlePerformReset} className="space-y-4">
                  <div className="space-y-1">
                    <label htmlFor="reset-new-password" className="label">New Password</label>
                    <div className="relative">
                      <input id="reset-new-password" type={resetShowPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        placeholder="•••••••• (min 6 characters)"
                        className="field pr-12"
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
                    <label htmlFor="reset-confirm-password" className="label">Confirm New Password</label>
                    <div className="relative">
                      <input id="reset-confirm-password" type={resetShowPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={resetConfirmPassword}
                        onChange={(e) => setResetConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="field pr-12"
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
                      <ArrowLeft size={16} /> Send a new link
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
    </>
  );
};

export default LoginPage;
