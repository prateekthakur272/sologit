import { useState } from "react";
import { createProfileId } from "@/features/profiles/profileUtils";
import { useProfileDraft } from "@/features/profiles/useProfileDraft";
import { Btn } from "@/shared/components/buttons";
import { ModalBox } from "@/shared/components/layout";
import { Spacer } from "@/shared/components/surfaces";
import { AppConfig } from "@/shared/lib/config";
import { AppStore } from "@/shared/lib/storage";
import { useAppStore } from "@/state/appStore";
import { useUiStore } from "@/state/uiStore";
import { StepIndicator } from "./StepIndicator";
import { AppearanceStep } from "./steps/AppearanceStep";
import { DoneStep } from "./steps/DoneStep";
import { ProfileStep } from "./steps/ProfileStep";
import { WelcomeStep } from "./steps/WelcomeStep";

const TOTAL_STEPS = 4;

/** Multi-step first-run onboarding wizard. */
export function OnboardingDialog() {
  const profiles = useAppStore((s) => s.profiles);
  const addProfile = useAppStore((s) => s.addProfile);
  const closeModal = useUiStore((s) => s.closeModal);
  const showToast = useUiStore((s) => s.showToast);
  const [step, setStep] = useState(0);
  // Held here so the typed profile survives moving between steps.
  const form = useProfileDraft({ label: "Personal" }, { existing: profiles });
  const [profileSaved, setProfileSaved] = useState(false);

  const finish = () => {
    AppStore.setFlag("onboardingDone", "true");
    closeModal();
  };

  const saveProfile = () => {
    if (!form.valid) {
      form.touchAll();
      return;
    }
    const profile = form.build(createProfileId());
    addProfile(profile);
    setProfileSaved(true);
    showToast(`Saved profile "${profile.label}"`);
  };

  return (
    <ModalBox
      title={`Welcome to ${AppConfig.NAME}`}
      onClose={finish}
      width={560}
      actions={
        <>
          <Btn label="Skip" onClick={finish} />
          <div className="grow" />
          {step > 0 && <Btn label="Back" onClick={() => setStep(step - 1)} />}
          {step < TOTAL_STEPS - 1 ? (
            <Btn
              label="Next"
              primary
              onClick={() => {
                if (step === 2 && !profileSaved && form.valid) saveProfile();
                setStep(step + 1);
              }}
            />
          ) : (
            <Btn label="Get Started" primary onClick={finish} />
          )}
        </>
      }
    >
      <StepIndicator step={step} total={TOTAL_STEPS} />
      <Spacer height={6} />
      {step === 0 && <WelcomeStep />}
      {step === 1 && <AppearanceStep />}
      {step === 2 && <ProfileStep form={form} saved={profileSaved} onEdit={() => setProfileSaved(false)} onSave={saveProfile} />}
      {step === 3 && <DoneStep onFinish={finish} />}
    </ModalBox>
  );
}
