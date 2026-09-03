import WelcomePanel from './WelcomePanel';
import LoginForm from './LoginForm';

import './LoginLayout.css';

export default function LoginLayout() {
  return (
    <div className="login-layout">
      <WelcomePanel />
      <LoginForm />
    </div>
  );
}
