import './WelcomePanel.css';

export default function WelcomePanel() {
  return (
    <div className="welcome-panel">
      <div className="welcome-content">
        <h2 className="welcome-title">
          <span className="welcome-subtitle">مرحبا بيك</span>
          <span className="welcome-main">في</span>
          <span className="welcome-brand">orange</span>
        </h2>
      </div>
    </div>
  );
}
