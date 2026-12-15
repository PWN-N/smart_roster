
import { useState } from "react";
import {
  UserRound,
  Settings,
  LogOut,
  ChevronDown,
  CircleUserRound,
} from "lucide-react";

import "./UserProfile.css";

interface UserProfileProps {
  name?: string;
  role?: string;
  email?: string;
  avatarUrl?: string;
  onProfileClick?: () => void;
  onSettingsClick?: () => void;
  onLogout?: () => void;
}

function UserProfile({
  name = "Admin User",
  role = "Administrator",
  email = "admin@smartroster.com",
  avatarUrl,
  onProfileClick,
  onSettingsClick,
  onLogout,
}: UserProfileProps) {
  const [isOpen, setIsOpen] = useState(false);

  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleAction = (callback?: () => void) => {
    setIsOpen(false);
    callback?.();
  };

  return (
    <div className="profile-wrapper">
      <button
        className="profile-trigger"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label="Open user profile menu"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={`${name}'s profile`}
            className="profile-avatar"
          />
        ) : (
          <div className="profile-avatar profile-initials">
            {initials}
          </div>
        )}

        <div className="profile-trigger-info">
          <strong>{name}</strong>
          <span>{role}</span>
        </div>

        <ChevronDown
          size={16}
          className={`profile-chevron ${isOpen ? "rotated" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="profile-dropdown">
          <div className="profile-dropdown-header">
            <div className="profile-avatar profile-initials">
              {initials}
            </div>

            <div>
              <strong>{name}</strong>
              <span>{email}</span>
            </div>
          </div>

          <div className="profile-menu">
            <button
              className="profile-menu-item"
              onClick={() => handleAction(onProfileClick)}
            >
              <UserRound size={17} />
              <span>My Profile</span>
            </button>

            <button
              className="profile-menu-item"
              onClick={() => handleAction(onSettingsClick)}
            >
              <Settings size={17} />
              <span>Account Settings</span>
            </button>

            <div className="profile-menu-divider" />

            <button
              className="profile-menu-item logout-item"
              onClick={() => handleAction(onLogout)}
            >
              <LogOut size={17} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserProfile;
