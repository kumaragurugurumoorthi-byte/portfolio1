
import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Auth } from './components/Auth';
import { PermissionsIntro } from './components/PermissionsIntro';
import { Dashboard } from './components/Dashboard';
import { Earn } from './components/Earn';
import { History } from './components/History';
import { Account } from './components/Account';
import { User, AppView, RecycledItem, Redemption, AnalysisResult } from './types';

// Mock Data for a fresh login
const MOCK_USER: User = {
  name: "Chennai Citizen",
  email: "user@chennai.clean",
  totalPoints: 100, // Starting bonus
  totalWeight: 0,
  balance: 0
};

// Internal View State to include Permissions
enum InternalView {
  AUTH = 'AUTH',
  PERMISSIONS = 'PERMISSIONS',
  APP = 'APP'
}

const App: React.FC = () => {
  const [internalView, setInternalView] = useState<InternalView>(InternalView.AUTH);
  const [appView, setAppView] = useState<AppView>(AppView.DASHBOARD);
  
  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<RecycledItem[]>([]);
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [darkMode, setDarkMode] = useState(false);
  const [authError, setAuthError] = useState<string>('');
  const [isInitializing, setIsInitializing] = useState(true);

  // Initialize Dark Mode & Check Session
  useEffect(() => {
    // Theme
    const isDark = localStorage.getItem('recycle_smart_theme') === 'dark';
    setDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
    }

    // Session Checker
    const activeSessionEmail = localStorage.getItem('recycle_active_session');
    if (activeSessionEmail) {
        const storedUserData = localStorage.getItem(`recycle_user_${activeSessionEmail}`);
        if (storedUserData) {
            try {
                const parsedUser = JSON.parse(storedUserData);
                setUser(parsedUser);
                
                // Check if permissions already granted for this session/device
                const permsGranted = localStorage.getItem('recycle_permissions_granted') === 'true';
                if (permsGranted) {
                    setInternalView(InternalView.APP);
                } else {
                    setInternalView(InternalView.PERMISSIONS);
                }
            } catch (e) {
                console.error("Failed to restore session", e);
                localStorage.removeItem('recycle_active_session');
            }
        }
    }
    setIsInitializing(false);
  }, []);

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem('recycle_smart_theme', newMode ? 'dark' : 'light');
    if (newMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handlePermissionsGranted = () => {
      localStorage.setItem('recycle_permissions_granted', 'true');
      setInternalView(InternalView.APP);
  };

  const postLoginRedirect = (email: string) => {
      // Check permissions logic after login
      const permsGranted = localStorage.getItem('recycle_permissions_granted') === 'true';
      if (permsGranted) {
          setInternalView(InternalView.APP);
      } else {
          setInternalView(InternalView.PERMISSIONS);
      }
      setAppView(AppView.DASHBOARD);
  };

  const handleLogin = (email: string, password?: string) => {
    setAuthError('');
    
    // If password is NOT provided, treat it as a Google OAuth login (Simulation)
    const isGoogleAuth = !password;

    if (isGoogleAuth) {
        // If user doesn't exist in local storage, create a default profile for them
        const storedUserData = localStorage.getItem(`recycle_user_${email}`);
        if (!storedUserData) {
            const newUser = { 
                ...MOCK_USER, 
                email, 
                name: email.split('@')[0].replace(/[._]/g, ' ').toUpperCase() 
            };
            setUser(newUser);
            localStorage.setItem(`recycle_user_${email}`, JSON.stringify(newUser));
        } else {
            setUser(JSON.parse(storedUserData));
        }
        
        localStorage.setItem('recycle_active_session', email);
        postLoginRedirect(email);
        return;
    }

    // Actual Authentication Logic for Standard Users
    const storedAuth = localStorage.getItem(`recycle_auth_${email}`);
    
    if (!storedAuth) {
        setAuthError('User not found. Please register.');
        return;
    }

    if (!password) {
        setAuthError('Password required.');
        return;
    }

    try {
        const authData = JSON.parse(storedAuth);
        if (authData.password === password) {
            // Login Success
            const storedUserData = localStorage.getItem(`recycle_user_${email}`);
            if (storedUserData) {
                setUser(JSON.parse(storedUserData));
                localStorage.setItem('recycle_active_session', email);
                postLoginRedirect(email);
            } else {
                setAuthError('Account data corrupted.');
            }
        } else {
            setAuthError('Invalid credentials. Access denied.');
        }
    } catch (e) {
        setAuthError('Authentication error. Try again.');
    }
  };

  const handleSignUp = (name: string, email: string, password: string) => {
    setAuthError('');
    
    if (localStorage.getItem(`recycle_auth_${email}`)) {
        setAuthError('Account already exists. Please login.');
        return;
    }

    const newUser: User = {
        name,
        email,
        totalPoints: 50, // Signup bonus
        totalWeight: 0,
        balance: 0
    };

    // 1. Store Credentials (Simulated DB)
    localStorage.setItem(`recycle_auth_${email}`, JSON.stringify({ password }));
    
    // 2. Store Profile Data
    localStorage.setItem(`recycle_user_${email}`, JSON.stringify(newUser));
    
    // 3. Set Active Session
    localStorage.setItem('recycle_active_session', email);
    
    setUser(newUser);
    postLoginRedirect(email);
  };

  const handleLogout = () => {
    localStorage.removeItem('recycle_active_session');
    // We do not remove permissions granted to avoid annoying user on re-login
    setUser(null);
    setInternalView(InternalView.AUTH);
    setAuthError('');
  };

  const handleScanSuccess = (result: AnalysisResult) => {
    if (!user) return;

    // IGNORE INVALID OR NON-WASTE ITEMS
    if (result.confidence === 0 || result.points === 0) {
        return; 
    }

    // Add to history
    const newItem: RecycledItem = {
        id: Date.now().toString(),
        itemName: result.itemName,
        material: result.material,
        weight: result.weight,
        points: result.points,
        timestamp: new Date().toLocaleString()
    };

    setHistory(prev => [newItem, ...prev]);

    // Update User Stats
    const updatedUser = {
        ...user,
        totalPoints: user.totalPoints + result.points,
        totalWeight: user.totalWeight + result.weight
    };
    
    setUser(updatedUser);
    localStorage.setItem(`recycle_user_${user.email}`, JSON.stringify(updatedUser));
  };

  const handleRedeem = (amount: number, method: 'UPI' | 'Wallet' | 'Voucher' | 'Store', itemName?: string) => {
    if (!user) return;

    // Create redemption record
    const newRedemption: Redemption = {
        id: Date.now().toString(),
        amount,
        itemName,
        method,
        timestamp: new Date().toLocaleString(),
        status: 'completed'
    };
    
    setRedemptions(prev => [newRedemption, ...prev]);

    let pointsToDeduct = 0;
    if (method === 'Store') {
        pointsToDeduct = amount; 
    } else {
        // Cash flow: 1 Point = ₹0.50 
        pointsToDeduct = amount / 0.50;
    }

    const updatedUser = {
        ...user,
        totalPoints: Math.max(0, user.totalPoints - pointsToDeduct)
    };

    setUser(updatedUser);
    localStorage.setItem(`recycle_user_${user.email}`, JSON.stringify(updatedUser));
  };

  if (isInitializing) {
      return (
          <div className="min-h-screen bg-off-white dark:bg-dark-bg flex items-center justify-center">
              <div className="w-12 h-12 border-4 border-swiss-red border-t-transparent rounded-full animate-spin"></div>
          </div>
      );
  }

  // 1. Auth View
  if (internalView === InternalView.AUTH || !user) {
    return <Auth onLogin={handleLogin} onSignUp={handleSignUp} error={authError} />;
  }

  // 2. Permissions View
  if (internalView === InternalView.PERMISSIONS) {
      return <PermissionsIntro onGrant={handlePermissionsGranted} />;
  }

  // 3. Main App View
  return (
    <Layout 
        currentView={appView} 
        onChangeView={setAppView} 
        onLogout={handleLogout} 
        isDarkMode={darkMode} 
        onToggleTheme={toggleDarkMode}
    >
      {appView === AppView.DASHBOARD && (
        <Dashboard user={user} onScanSuccess={handleScanSuccess} />
      )}
      {appView === AppView.EARN && (
        <Earn user={user} redemptions={redemptions} onRedeem={handleRedeem} />
      )}
      {appView === AppView.HISTORY && (
        <History items={history} />
      )}
      {appView === AppView.ACCOUNT && (
        <Account user={user} onLogout={handleLogout} />
      )}
    </Layout>
  );
};

export default App;
