/// The dialog currently shown; one `Modal<Name>` subclass per dialog.
sealed class Modal {
  const Modal();
}

/// Single-line text prompt.
class ModalPrompt extends Modal {
  const ModalPrompt({
    required this.title,
    required this.initial,
    required this.label,
    required this.confirm,
    required this.onOk,
  });
  final String title;
  final String initial;
  final String label;
  final String confirm;
  final void Function(String) onOk;
}

/// Yes/no confirmation.
class ModalConfirm extends Modal {
  const ModalConfirm({
    required this.title,
    required this.message,
    required this.confirm,
    required this.onOk,
  });
  final String title;
  final String message;
  final String confirm;
  final void Function() onOk;
}

/// Preferences dialog.
class ModalSettings extends Modal {
  const ModalSettings();
  @override
  bool operator ==(Object other) => other is ModalSettings;
  @override
  int get hashCode => 1;
}

/// About dialog.
class ModalAbout extends Modal {
  const ModalAbout();
  @override
  bool operator ==(Object other) => other is ModalAbout;
  @override
  int get hashCode => 2;
}

/// Developer / GitHub info dialog.
class ModalDeveloper extends Modal {
  const ModalDeveloper();
  @override
  bool operator ==(Object other) => other is ModalDeveloper;
  @override
  int get hashCode => 3;
}

/// Command palette.
class ModalPalette extends Modal {
  const ModalPalette();
  @override
  bool operator ==(Object other) => other is ModalPalette;
  @override
  int get hashCode => 4;
}

/// Update-available announcement.
class ModalUpdateAvailable extends Modal {
  const ModalUpdateAvailable({required this.version});
  final String version;

  @override
  bool operator ==(Object other) =>
      other is ModalUpdateAvailable && other.version == version;
  @override
  int get hashCode => Object.hash('update', version);
}

/// Prompt shown when the system `git` executable is not found on PATH.
class ModalInstallGit extends Modal {
  const ModalInstallGit();
  @override
  bool operator ==(Object other) => other is ModalInstallGit;
  @override
  int get hashCode => 5;
}

/// First-time onboarding wizard.
class ModalOnboarding extends Modal {
  const ModalOnboarding();
  @override
  bool operator ==(Object other) => other is ModalOnboarding;
  @override
  int get hashCode => 6;
}

/// Repository health scan listing the largest blobs in Git history.
class ModalLargeFiles extends Modal {
  const ModalLargeFiles();
  @override
  bool operator ==(Object other) => other is ModalLargeFiles;
  @override
  int get hashCode => 7;
}
