import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { authService, User, Company, AuthTokens, LoginRequest, RegisterRequest, SwitchCompanyRequest } from "../services/authService";

interface AuthContextType {
  user: User | null;
  company: Company | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, firstName: string, lastName: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: { firstName?: string; lastName?: string; email?: string }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  switchCompany: (companyId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const response = await authService.getCurrentUser();
        if (response.success && response.data) {
          setUser(response.data);
          setIsAuthenticated(true);
          
          // Get company data
          try {
            const companyResponse = await authService.getCompany();
            if (companyResponse.success && companyResponse.data) {
              setCompany(companyResponse.data);
            }
          } catch (error) {
            console.warn("Failed to load company data:", error);
          }
        }
      } catch (error) {
        console.warn("Auth initialization failed:", error);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      // Load company data when user is authenticated
      const loadCompany = async () => {
        try {
          const response = await authService.getCompany();
          if (response.success && response.data) {
            setCompany(response.data);
          }
        } catch (error) {
          console.warn("Failed to load company data:", error);
        }
      };
      
      loadCompany();
    }
  }, [isAuthenticated]);

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const loginData: LoginRequest = { email, password };
      const response = await authService.login(loginData);
      
      if (response.success && response.data) {
        const { user, accessToken, refreshToken } = response.data;
        
        setUser(user);
        setIsAuthenticated(true);
        
        // Store tokens in format expected by apiClient
        localStorage.setItem("auth_tokens", JSON.stringify({
          accessToken,
          refreshToken
        }));
        
        // Load company data
        try {
          const companyResponse = await authService.getCompany();
          if (companyResponse.success && companyResponse.data) {
            setCompany(companyResponse.data);
          }
        } catch (error) {
          console.warn("Failed to load company data:", error);
        }
      }
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (email: string, password: string, firstName: string, lastName: string) => {
    try {
      setIsLoading(true);
      const registerData: RegisterRequest = { 
        email, 
        password, 
        firstName, 
        lastName
      };
      const response = await authService.register(registerData);
      
      if (response.success && response.data) {
        const { user, accessToken, refreshToken } = response.data;
        
        setUser(user);
        setIsAuthenticated(true);
        
        // Store tokens in format expected by apiClient
        localStorage.setItem("auth_tokens", JSON.stringify({
          accessToken,
          refreshToken
        }));
        
        // Load company data
        try {
          const companyResponse = await authService.getCompany();
          if (companyResponse.success && companyResponse.data) {
            setCompany(companyResponse.data);
          }
        } catch (error) {
          console.warn("Failed to load company data:", error);
        }
      }
    } catch (error) {
      console.error("Registration failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.warn("Logout request failed:", error);
    } finally {
      setUser(null);
      setCompany(null);
      setIsAuthenticated(false);
      localStorage.removeItem("auth_tokens");
    }
  };

  const updateProfile = async (data: { firstName?: string; lastName?: string; email?: string }) => {
    try {
      setIsLoading(true);
      const response = await authService.updateProfile(data);
      
      if (response.success && response.data) {
        setUser(response.data);
      }
    } catch (error) {
      console.error("Profile update failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    try {
      setIsLoading(true);
      await authService.changePassword({ currentPassword, newPassword });
    } catch (error) {
      console.error("Password change failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const switchCompany = async (companyId: string) => {
    try {
      setIsLoading(true);
      const switchData: SwitchCompanyRequest = { companyId };
      const response = await authService.switchCompany(switchData);
      
      if (response.success && response.data) {
        const { user: newUser, company: newCompany } = response.data;
        setUser(newUser);
        setCompany(newCompany);
      }
    } catch (error) {
      console.error("Company switch failed:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const value: AuthContextType = {
    user,
    company,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    switchCompany,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
