import 'package:flutter/widgets.dart';
import 'package:sologit/app/app_state.dart';
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/field.dart';
import 'package:sologit/components/layout.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/features/developer/developer_dialog.dart';
import 'package:sologit/features/onboarding/onboarding_dialog.dart';
import 'package:sologit/features/preferences/preferences.dart';
import 'package:sologit/features/shell/app.dart' show TITLE_BAR_HEIGHT;
import 'package:sologit/features/shell/menus.dart';
import 'package:sologit/features/shell/palette.dart';
import 'package:sologit/platform/platform.dart';
import 'package:sologit/src/rust/api/git.dart' as rust;
import 'package:sologit/state/repo_controller.dart';
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';

/// Shows whichever modal dialog is currently open.
class Modals extends StatelessWidget {
  const Modals({super.key, required this.state, this.repo, this.onRecheckGit});
  final AppState state;
  final RepoController? repo;
  final Future<bool> Function()? onRecheckGit;

  @override
  Widget build(BuildContext context) {
    final m = state.modal;
    if (m == null) return const SizedBox.shrink();
    return Positioned(
      left: 0,
      right: 0,
      top: TITLE_BAR_HEIGHT,
      bottom: 0,
      child: _dialog(m),
    );
  }

  Widget _dialog(Modal m) => switch (m) {
    ModalPrompt() => _PromptDialog(state: state, m: m),
    ModalConfirm() => ModalBox(
      title: m.title,
      onClose: () => state.modal = null,
      width: 420,
      actions: [
        Btn(label: 'Cancel', onClick: () => state.modal = null),
        Btn(
          label: m.confirm,
          onClick: () {
            state.modal = null;
            m.onOk();
          },
          primary: true,
        ),
      ],
      content: [T(m.message)],
    ),
    ModalSettings() => PreferencesDialog(state: state),
    ModalAbout() => AboutDialog(state: state),
    ModalDeveloper() => DeveloperDialog(state: state),
    ModalPalette() => Palette(state: state, repo: repo),
    ModalUpdateAvailable() => UpdateAvailableDialog(
      state: state,
      version: m.version,
    ),
    ModalInstallGit() => _InstallGitDialog(
      state: state,
      onRecheckGit: onRecheckGit,
    ),
    ModalOnboarding() => OnboardingDialog(state: state, repo: repo),
    ModalLargeFiles() => _LargeFilesDialog(state: state, repo: repo),
  };
}

class _PromptDialog extends StatefulWidget {
  const _PromptDialog({required this.state, required this.m});
  final AppState state;
  final ModalPrompt m;

  @override
  State<_PromptDialog> createState() => _PromptDialogState();
}

class _PromptDialogState extends State<_PromptDialog> {
  late String value = widget.m.initial;
  final FocusNode focus = FocusNode();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) focus.requestFocus();
    });
  }

  @override
  void dispose() {
    focus.dispose();
    super.dispose();
  }

  void _submit() {
    final v = value.trim();
    if (v.isEmpty) return;
    widget.state.modal = null;
    widget.m.onOk(v);
  }

  @override
  Widget build(BuildContext context) => ModalBox(
    title: widget.m.title,
    onClose: () => widget.state.modal = null,
    width: 440,
    actions: [
      Btn(label: 'Cancel', onClick: () => widget.state.modal = null),
      Btn(
        label: widget.m.confirm,
        onClick: _submit,
        primary: true,
        enabled: value.trim().isNotEmpty,
      ),
    ],
    content: [
      SectionLabel(widget.m.label),
      Field(
        value: value,
        onChange: (v) => setState(() => value = v),
        focusRequester: focus,
        onEnter: _submit,
      ),
    ],
  );
}

class _InstallGitDialog extends StatelessWidget {
  const _InstallGitDialog({required this.state, this.onRecheckGit});
  final AppState state;
  final Future<bool> Function()? onRecheckGit;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final (String cmd, String url, String osName) = Platform.isMac
        ? ('xcode-select --install', 'https://git-scm.com/download/mac', 'macOS')
        : Platform.isWindows
        ? (
            'winget install --id Git.Git -e --source winget',
            'https://git-scm.com/download/win',
            'Windows',
          )
        : ('sudo apt install git', 'https://git-scm.com/download/linux', 'Linux');

    return ModalBox(
      title: 'Git Not Found',
      onClose: () => state.modal = null,
      width: 480,
      actions: [
        Btn(label: 'Later', onClick: () => state.modal = null),
        Btn(
          label: 'Download Git',
          icon: Ic.open,
          onClick: () => Platform.openUrl(url),
        ),
        if (onRecheckGit != null)
          Btn(
            label: 'Check Again',
            primary: true,
            onClick: () async {
              final ok = await onRecheckGit!();
              if (ok) {
                state.modal = null;
                state.showToast('Git detected');
              } else {
                state.showToast('Git is still not found on PATH');
              }
            },
          ),
      ],
      content: [
        T(
          'SoloGit uses the system git CLI for commits, staging, branches, and remotes. '
          'Install Git for $osName using the command below or the download page.',
          color: p.muted,
          size: 12.5,
        ),
        const SizedBox(height: 4),
        Container(
          padding: const EdgeInsets.only(left: 10, right: 6, top: 6, bottom: 6),
          decoration: BoxDecoration(
            color: p.field,
            borderRadius: BorderRadius.circular(6),
            border: Border.all(color: p.border),
          ),
          child: Row(
            spacing: 8,
            children: [
              Expanded(child: T(cmd, mono: true, size: 12)),
              IconBtn(
                icon: Ic.copy,
                size: 14,
                onClick: () {
                  Platform.copy(cmd);
                  state.showToast('Copied install command');
                },
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _LargeFilesDialog extends StatefulWidget {
  const _LargeFilesDialog({required this.state, required this.repo});
  final AppState state;
  final RepoController? repo;

  @override
  State<_LargeFilesDialog> createState() => _LargeFilesDialogState();
}

class _LargeFilesDialogState extends State<_LargeFilesDialog> {
  bool _loading = true;
  List<rust.LargeFileEntryDto> _entries = const [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final repo = widget.repo;
    if (repo == null) {
      setState(() => _loading = false);
      return;
    }
    final list = await repo.findLargeFiles(limit: 25);
    if (!mounted) return;
    setState(() {
      _entries = list;
      _loading = false;
    });
  }

  String _fmtBytes(BigInt b) {
    final n = b.toDouble();
    if (n >= 1024 * 1024) return '${(n / (1024 * 1024)).toStringAsFixed(1)} MB';
    if (n >= 1024) return '${(n / 1024).toStringAsFixed(1)} KB';
    return '${b.toInt()} B';
  }

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final repo = widget.repo;
    return ModalBox(
      title: 'Largest Files in History',
      onClose: () => widget.state.modal = null,
      width: 560,
      actions: [
        Btn(label: 'Close', onClick: () => widget.state.modal = null),
      ],
      content: [
        if (_loading)
          Padding(
            padding: const EdgeInsets.all(20),
            child: Center(
              child: T('Scanning repository history…', color: p.muted),
            ),
          )
        else if (_entries.isEmpty)
          Padding(
            padding: const EdgeInsets.all(20),
            child: Center(
              child: T('No blobs found in history.', color: p.muted),
            ),
          )
        else
          ConstrainedBox(
            constraints: const BoxConstraints(maxHeight: 340),
            child: ListView.builder(
              shrinkWrap: true,
              itemCount: _entries.length,
              itemBuilder: (ctx, i) {
                final e = _entries[i];
                return Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    border: Border(
                      bottom: BorderSide(
                        color: p.border.withValues(alpha: 0.4),
                      ),
                    ),
                  ),
                  child: Row(
                    spacing: 8,
                    children: [
                      SizedBox(
                        width: 68,
                        child: Text(
                          _fmtBytes(e.sizeBytes),
                          style: monoStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: e.sizeBytes.toInt() >= 1024 * 1024
                                ? p.err
                                : p.warn,
                          ).copyWith(decoration: TextDecoration.none),
                        ),
                      ),
                      Expanded(
                        child: Text(
                          e.path,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: monoStyle(
                            fontSize: 11.5,
                            color: p.text,
                          ).copyWith(decoration: TextDecoration.none),
                        ),
                      ),
                      if (repo != null)
                        Btn(
                          label: 'Purge…',
                          onClick: () {
                            widget.state.modal = null;
                            AppMenus.purgePathFromHistory(
                              widget.state,
                              repo,
                              initialPath: e.path,
                            );
                          },
                        ),
                    ],
                  ),
                );
              },
            ),
          ),
      ],
    );
  }
}
