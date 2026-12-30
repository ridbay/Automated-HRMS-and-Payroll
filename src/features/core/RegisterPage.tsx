import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { User as UserType } from '../../types/index';
import AuthLayout from './AuthLayout';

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
    <AuthLayout
      wide
      title="Create your company account"
      description="You become its first administrator. Add your people and pay settings once you are in."
      footer={
        <>
          Already have an account? <button type="button" onClick={onNavigateLogin} className="btn-link">Log in</button>
        </>
      }
    >
          <form onSubmit={handleRegister} className="space-y-4">
            {errorMsg && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="reg-company" className="label">Company Name</label>
                <div className="relative">
                  <input id="reg-company" type="text" 
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="field"
                    placeholder="Acme Corp"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="reg-industry" className="label">Industry</label>
                <div className="relative">
                  <input id="reg-industry" type="text" 
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="field"
                    placeholder="Technology"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="reg-first" className="label">First Name</label>
                <div className="relative">
                  <input id="reg-first" type="text" 
                    value={adminFirstName}
                    onChange={(e) => setAdminFirstName(e.target.value)}
                    className="field"
                    placeholder="Jane"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="reg-last" className="label">Last Name</label>
                <div className="relative">
                  <input id="reg-last" type="text" 
                    value={adminLastName}
                    onChange={(e) => setAdminLastName(e.target.value)}
                    className="field"
                    placeholder="Doe"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-email" className="label">Work Email Address</label>
              <div className="relative">
                <input id="reg-email" type="email" 
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="field"
                  placeholder="name@company.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-password" className="label">Password</label>
              <div className="relative">
                <input id="reg-password" type={showPassword ? "text" : "password"} 
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="field pr-12"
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
    </AuthLayout>
  );
};

export default RegisterPage;
