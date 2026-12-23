import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatMemberCode } from '../../types';
import { Button } from '../../components/ui/Button';
import { Avatar, Card } from '../../components/ui/Card';

export function ProfileSettingsPage() {
  const { currentUser, updateOwnProfile, uploadAvatarPhoto, changeOwnPassword, toast } = useApp();

  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [title, setTitle] = useState(currentUser?.title ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [profilePhotoPath, setProfilePhotoPath] = useState<string | null>(
    currentUser?.profilePhotoPath ?? null
  );
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(
    currentUser?.profilePhoto ?? null
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    setFullName(currentUser.fullName);
    setTitle(currentUser.title);
    setPhone(currentUser.phone);
    setProfilePhotoPath(currentUser.profilePhotoPath);
    setProfilePhotoUrl(currentUser.profilePhoto);
  }, [currentUser]);

  if (!currentUser) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast('Upload a PNG, JPG, or WEBP photo.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast('Profile photo must be under 2 MB.', 'error');
      return;
    }
    setUploadingPhoto(true);
    const res = await uploadAvatarPhoto(file);
    setUploadingPhoto(false);
    if (!res.ok) {
      toast('Could not upload photo.', 'error', res.error);
      return;
    }
    setProfilePhotoPath(res.filePath);
    setProfilePhotoUrl(res.signedUrl);
    toast('Photo uploaded. Save profile settings to apply.', 'info');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    await updateOwnProfile({ fullName, title, phone, profilePhotoPath });
    setSavingProfile(false);
  };

  const handleChangePwd = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    if (newPwd !== confirmPwd) {
      setPwdError('New passwords do not match.');
      return;
    }
    setPwdBusy(true);
    const res = await changeOwnPassword(currentPwd, newPwd);
    setPwdBusy(false);
    if (!res.ok) {
      setPwdError(res.error);
      return;
    }
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-5 pb-6 border-b border-[#E2E8F0]">
          <Avatar name={fullName || currentUser.fullName} photo={profilePhotoUrl} size="xl" />
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-xl font-bold text-[#172554]">{currentUser.fullName}</h2>
            <p className="text-xs text-[#64748B] font-mono mt-0.5">
              {formatMemberCode(currentUser.memberNo)} · {currentUser.role.toUpperCase()} · {currentUser.email}
            </p>
            <div className="flex items-center gap-2 mt-3">
              <label className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#1E293B] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoUpload}
                  disabled={uploadingPhoto}
                  className="sr-only"
                />
              </label>
              {profilePhotoPath ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setProfilePhotoPath(null);
                    setProfilePhotoUrl(null);
                  }}
                >
                  Remove Photo
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="prof-name" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div>
            <label htmlFor="prof-title" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Role Title
            </label>
            <input
              id="prof-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div className="sm:col-span-2 pt-1 flex justify-end">
            <Button type="submit" disabled={savingProfile || uploadingPhoto}>
              {savingProfile ? 'Saving...' : 'Save Profile Settings'}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <h3 className="font-display text-base font-bold text-[#172554] mb-4">Change Password</h3>
        {pwdError ? (
          <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4" role="alert">
            {pwdError}
          </p>
        ) : null}
        <form onSubmit={handleChangePwd} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="cp-curr" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Current Password
            </label>
            <input
              id="cp-curr"
              type="password"
              required
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div>
            <label htmlFor="cp-new" className="block text-xs font-semibold text-[#1E293B] mb-1">
              New Password (8+ chars)
            </label>
            <input
              id="cp-new"
              type="password"
              required
              minLength={8}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div>
            <label htmlFor="cp-confirm" className="block text-xs font-semibold text-[#1E293B] mb-1">
              Confirm Password
            </label>
            <input
              id="cp-confirm"
              type="password"
              required
              minLength={8}
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#E2E8F0] text-sm focus:border-[#2563EB] outline-none"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" variant="secondary" disabled={pwdBusy}>
              {pwdBusy ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
