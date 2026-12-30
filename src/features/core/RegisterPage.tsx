import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Zap, Mail, Lock, Eye, EyeOff, 
  ArrowRight, Building2, User
} from 'lucide-react';
import { User as UserType } from '../../types/index';

interface RegisterPageProps {
  onLogin: (user: UserType, token: string) => void;
  onNavigateLogin: () => void;
}

const RegisterPage: React.FC<RegisterPageProps> = ({ onLogin, onNavigateLogin }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [adminFirstName, setAdminFirstName] = useState('');
  const [adminLastName, setAdminLastName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  
  const [errorMsg, setErrorMsg] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    
    try {
      const { registerCompany } = await import('../../api/client');
      
      const payload = {
        companyName,
        industry,
        adminFirstName,
        adminLastName,
        adminEmail,
        adminPassword
      };

      const result = await registerCompany(payload);
      
      // On success, directly log them in
      onLogin(result.employee, result.token);
      
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during registration');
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

      <div className="card w-full max-w-lg p-6">
          <h1 className="mb-6 text-xl font-semibold text-slate-900">Create your company account</h1>

          <form onSubmit={handleRegister} className="space-y-4">
            {errorMsg && (
              <div role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="label">Company Name</label>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                  <input 
                    type="text" 
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="field pl-12"
                    placeholder="Acme Corp"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="label">Industry</label>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                  <input 
                    type="text" 
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="field pl-12"
                    placeholder="Technology"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="label">First Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                  <input 
                    type="text" 
                    value={adminFirstName}
                    onChange={(e) => setAdminFirstName(e.target.value)}
                    className="field pl-12"
                    placeholder="Jane"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="label">Last Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                  <input 
                    type="text" 
                    value={adminLastName}
                    onChange={(e) => setAdminLastName(e.target.value)}
                    className="field pl-12"
                    placeholder="Doe"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="label">Work Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <input 
                  type="email" 
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="field pl-12"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="field pl-12 pr-12"
                  placeholder="••••••••"
                  required
                  minLength={6}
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

            <button 
              type="submit"
              disabled={isLoading}
              className="btn btn-primary w-full"
            >
              {isLoading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"></div>
              ) : (
                <>Create account</>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              Already have an account? <button onClick={onNavigateLogin} className="btn-link">Log in</button>
            </p>
          </div>
        </div>
    </div>
  );
};

export default RegisterPage;
