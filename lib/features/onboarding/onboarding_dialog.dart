import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:sologit/app/app_state.dart';
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/field.dart';
import 'package:sologit/components/layout.dart';
import 'package:sologit/components/modifiers.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/core/model/model.dart';
import 'package:sologit/core/storage/storage.dart';
import 'package:sologit/features/shell/menus.dart';
import 'package:sologit/platform/platform.dart';
import 'package:sologit/state/repo_controller.dart';
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';
import 'package:sologit/utils/app_config.dart';

/// Multi-step first-run onboarding wizard.
class OnboardingDialog extends StatefulWidget {
  const OnboardingDialog({super.key, required this.state, this.repo});
  final AppState state;
  final RepoController? repo;

  @override
  State<OnboardingDialog> createState() => _OnboardingDialogState();
}

class _OnboardingDialogState extends State<OnboardingDialog> {
  static const int _totalSteps = 4;

  int _step = 0;
  bool _checkingGit = false;

  // Optional first Git profile fields (Step 3).
  String _label = 'Personal';
  String _name = '';
  String _email = '';
  String _sshKeyPath = '';
  bool _profileSaved = false;

  AppState get state => widget.state;
  RepoController? get repo => widget.repo;

  void _finish() {
    AppStore.setFlag('onboardingDone', 'true');
    state.modal = null;
  }

  void _saveProfile() {
    final label = _label.trim();
    final name = _name.trim();
    final email = _email.trim();
    if (label.isEmpty || name.isEmpty || email.isEmpty) return;
    state.addProfile(
      GitProfile(
        id: 'profile_${DateTime.now().microsecondsSinceEpoch}',
        label: label,
        name: name,
        email: email,
        sshKeyPath: _sshKeyPath.trim(),
      ),
    );
    setState(() => _profileSaved = true);
    state.showToast('Saved profile "$label"');
  }

  Future<void> _recheckGit() async {
    if (repo == null) return;
    setState(() => _checkingGit = true);
    await repo!.init();
    if (mounted) {
      setState(() => _checkingGit = false);
      if (!repo!.missingGit) {
        state.showToast('Git detected');
      } else {
        state.showToast('Git is still not found on PATH');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final canSaveProfile =
        _label.trim().isNotEmpty &&
        _name.trim().isNotEmpty &&
        _email.trim().isNotEmpty;

    return ModalBox(
      title: 'Welcome to ${AppConfig.NAME}',
      onClose: _finish,
      width: 560,
      actions: [
        Btn(label: 'Skip', onClick: _finish),
        const Spacer(),
        if (_step > 0)
          Btn(
            label: 'Back',
            onClick: () => setState(() => _step--),
          ),
        if (_step < _totalSteps - 1)
          Btn(
            label: 'Next',
            primary: true,
            onClick: () {
              if (_step == 2 && !_profileSaved && canSaveProfile) {
                _saveProfile();
              }
              setState(() => _step++);
            },
          )
        else
          Btn(
            label: 'Get Started',
            primary: true,
            onClick: _finish,
          ),
      ],
      content: [
        _StepIndicator(step: _step, total: _totalSteps),
        const SizedBox(height: 6),
        switch (_step) {
          0 => _buildWelcomeStep(p),
          1 => _buildAppearanceStep(p),
          2 => _buildProfileStep(p, canSaveProfile),
          _ => _buildFinishStep(p),
        },
      ],
    );
  }

  Widget _buildWelcomeStep(Pal p) {
    final missingGit = repo?.missingGit ?? false;
    final gitVer = repo?.gitVersion;
    final (String cmd, String url, String osName) = Platform.isMac
        ? ('xcode-select --install', 'https://git-scm.com/download/mac', 'macOS')
        : Platform.isWindows
        ? (
            'winget install --id Git.Git -e --source winget',
            'https://git-scm.com/download/win',
            'Windows',
          )
        : ('sudo apt install git', 'https://git-scm.com/download/linux', 'Linux');

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 12,
      children: [
        Row(
          spacing: 12,
          children: [
            Container(
              width: 48,
              height: 48,
              decoration: BoxDecoration(
                color: p.accent.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: p.accent.withValues(alpha: 0.3)),
              ),
              child: Center(child: Ico(Ic.logo, size: 28, tint: p.accent)),
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 2,
                children: [
                  T(
                    'Local-first Git without the clutter',
                    size: 16,
                    weight: FontWeight.w700,
                  ),
                  T(
                    'Powered by Rust (gitoxide) for fast local reads and your system Git CLI for safe mutations.',
                    size: 12,
                    color: p.muted,
                  ),
                ],
              ),
            ),
          ],
        ),
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: p.field,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(
              color: missingGit
                  ? p.warn.withValues(alpha: 0.5)
                  : p.ok.withValues(alpha: 0.35),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 8,
            children: [
              Row(
                spacing: 8,
                children: [
                  Ico(
                    missingGit ? Ic.warning : Ic.checkCircle,
                    size: 16,
                    tint: missingGit ? p.warn : p.ok,
                  ),
                  Expanded(
                    child: T(
                      missingGit
                          ? 'Git CLI not found on PATH'
                          : (gitVer != null && gitVer.isNotEmpty
                                ? 'Git detected ($gitVer)'
                                : 'Ready to inspect local repositories'),
                      size: 12.5,
                      weight: FontWeight.w600,
                    ),
                  ),
                  if (repo != null)
                    Btn(
                      label: _checkingGit ? 'Checking…' : 'Check Again',
                      enabled: !_checkingGit,
                      onClick: () => unawaited(_recheckGit()),
                    ),
                ],
              ),
              if (missingGit) ...[
                T(
                  'Install Git for $osName to enable staging, commits, branches, and remotes:',
                  size: 11.5,
                  color: p.muted,
                ),
                Row(
                  spacing: 6,
                  children: [
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: p.panel,
                          borderRadius: BorderRadius.circular(5),
                          border: Border.all(color: p.border),
                        ),
                        child: T(cmd, mono: true, size: 11.5),
                      ),
                    ),
                    IconBtn(
                      icon: Ic.copy,
                      size: 14,
                      onClick: () {
                        Platform.copy(cmd);
                        state.showToast('Copied install command');
                      },
                    ),
                    Btn(
                      label: 'Download',
                      onClick: () => unawaited(Platform.openUrl(url)),
                    ),
                  ],
                ),
              ] else
                T(
                  'Your hooks, GPG/SSH signing, credential helpers, and includeIf rules continue working natively.',
                  size: 11.5,
                  color: p.muted,
                ),
            ],
          ),
        ),
        _FeatureBullet(
          icon: Ic.branch,
          text: 'Parallel commit-graph lanes, merge curves, and worktree tabs',
        ),
        _FeatureBullet(
          icon: Ic.compare,
          text: 'Virtualized Unified & Side-by-Side diffs with List / Tree changes view',
        ),
        _FeatureBullet(
          icon: Ic.history,
          text: 'Built-in 3-way conflict resolver and safe Reflog time travel',
        ),
      ],
    );
  }

  Widget _buildAppearanceStep(Pal p) {
    final s = state.settings;
    return ListenableBuilder(
      listenable: state,
      builder: (context, _) {
        final cur = state.settings;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 14,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 2,
              children: [
                T('Appearance & Layout', size: 15, weight: FontWeight.w700),
                T(
                  'Pick your defaults. Changes apply live and can be adjusted anytime in Preferences.',
                  size: 12,
                  color: p.muted,
                ),
              ],
            ),
            _ChoiceGroup(
              label: 'THEME',
              children: [
                for (final m in ThemeMode.values)
                  _ChoiceChip(
                    label: m.label,
                    selected: cur.theme == m,
                    onTap: () => state.updateSettings(cur.copyWith(theme: m)),
                  ),
              ],
            ),
            _ChoiceGroup(
              label: 'CHANGES VIEW',
              children: [
                _ChoiceChip(
                  label: 'List (Flat paths)',
                  selected: !cur.changesTreeMode,
                  onTap: () =>
                      state.updateSettings(s.copyWith(changesTreeMode: false)),
                ),
                _ChoiceChip(
                  label: 'Tree (Compacted dirs)',
                  selected: cur.changesTreeMode,
                  onTap: () => state.updateSettings(
                    cur.copyWith(changesTreeMode: true),
                  ),
                ),
              ],
            ),
            _ChoiceGroup(
              label: 'DIFF LAYOUT',
              children: [
                _ChoiceChip(
                  label: 'Unified',
                  selected: !cur.diffSideBySide,
                  onTap: () => state.updateSettings(
                    cur.copyWith(diffSideBySide: false),
                  ),
                ),
                _ChoiceChip(
                  label: 'Side by Side',
                  selected: cur.diffSideBySide,
                  onTap: () => state.updateSettings(
                    cur.copyWith(diffSideBySide: true),
                  ),
                ),
              ],
            ),
          ],
        );
      },
    );
  }

  Widget _buildProfileStep(Pal p, bool canSave) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 10,
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 2,
          children: [
            T(
              'Add a Git Profile (Optional)',
              size: 15,
              weight: FontWeight.w700,
            ),
            T(
              'Manage multiple identities (Personal, Work, OSS). SoloGit writes only to each repo\'s local .git/config and never modifies global ~/.gitconfig.',
              size: 12,
              color: p.muted,
            ),
          ],
        ),
        Row(
          spacing: 8,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 4,
                children: [
                  const SectionLabel('LABEL'),
                  Field(
                    value: _label,
                    onChange: (v) => setState(() {
                      _label = v;
                      _profileSaved = false;
                    }),
                    placeholder: 'Personal',
                  ),
                ],
              ),
            ),
            Expanded(
              flex: 2,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 4,
                children: [
                  const SectionLabel('USER NAME'),
                  Field(
                    value: _name,
                    onChange: (v) => setState(() {
                      _name = v;
                      _profileSaved = false;
                    }),
                    placeholder: 'Your Name',
                  ),
                ],
              ),
            ),
          ],
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 4,
          children: [
            const SectionLabel('EMAIL'),
            Field(
              value: _email,
              onChange: (v) => setState(() {
                _email = v;
                _profileSaved = false;
              }),
              placeholder: 'you@example.com',
            ),
          ],
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 4,
          children: [
            const SectionLabel('SSH KEY PATH (OPTIONAL)'),
            Field(
              value: _sshKeyPath,
              onChange: (v) => setState(() {
                _sshKeyPath = v;
                _profileSaved = false;
              }),
              placeholder: '~/.ssh/id_ed25519',
              mono: true,
            ),
          ],
        ),
        Row(
          spacing: 8,
          children: [
            Btn(
              label: _profileSaved ? 'Saved' : 'Save Profile',
              icon: _profileSaved ? Ic.check : Ic.add,
              enabled: canSave && !_profileSaved,
              onClick: _saveProfile,
            ),
            if (_profileSaved)
              T(
                'You can add more profiles anytime in Preferences → Profiles.',
                size: 11.5,
                color: p.ok,
              ),
          ],
        ),
      ],
    );
  }

  Widget _buildFinishStep(Pal p) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: 12,
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 2,
          children: [
            T('You\'re all set', size: 15, weight: FontWeight.w700),
            T(
              'Open an existing repository, initialize a new one, or clone from a remote URL.',
              size: 12,
              color: p.muted,
            ),
          ],
        ),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            Btn(
              label: 'Open Repository…',
              icon: Ic.folderOpen,
              primary: true,
              onClick: () {
                _finish();
                unawaited(AppMenus.openRepo(state));
              },
            ),
            if (repo != null) ...[
              Btn(
                label: 'Init Repo',
                icon: Ic.newFolder,
                onClick: () {
                  _finish();
                  unawaited(AppMenus.initRepo(state, repo));
                },
              ),
              Btn(
                label: 'Clone Repo',
                icon: Ic.download,
                onClick: () {
                  _finish();
                  AppMenus.cloneRepo(state, repo);
                },
              ),
            ],
          ],
        ),
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: p.field,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: p.border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            spacing: 6,
            children: [
              const SectionLabel('KEY SHORTCUTS'),
              _ShortcutRow(
                keys: Platform.isMac ? '⌘K' : 'Ctrl+K',
                desc: 'Command Palette (repos, branches, Git actions, profiles)',
              ),
              _ShortcutRow(
                keys: Platform.isMac ? '⌘O' : 'Ctrl+O',
                desc: 'Open Repository',
              ),
              _ShortcutRow(
                keys: Platform.isMac ? '⌘1–4' : 'Ctrl+1–4',
                desc: 'Switch Changes / Graph / Conflicts / Reflog',
              ),
              _ShortcutRow(
                keys: Platform.isMac ? '⌘B' : 'Ctrl+B',
                desc: 'Toggle Sidebar',
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _StepIndicator extends StatelessWidget {
  const _StepIndicator({required this.step, required this.total});
  final int step;
  final int total;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return Row(
      spacing: 6,
      children: [
        for (var i = 0; i < total; i++)
          AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            width: i == step ? 24 : 8,
            height: 6,
            decoration: BoxDecoration(
              color: i == step
                  ? p.accent
                  : (i < step ? p.accent.withValues(alpha: 0.45) : p.border),
              borderRadius: BorderRadius.circular(3),
            ),
          ),
        const Spacer(),
        T('Step ${step + 1} of $total', size: 11, color: p.muted, mono: true),
      ],
    );
  }
}

class _FeatureBullet extends StatelessWidget {
  const _FeatureBullet({required this.icon, required this.text});
  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return Row(
      spacing: 8,
      children: [
        Ico(icon, size: 14, tint: p.accent),
        Expanded(child: T(text, size: 12, color: p.text)),
      ],
    );
  }
}

class _ChoiceGroup extends StatelessWidget {
  const _ChoiceGroup({required this.label, required this.children});
  final String label;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: 6,
    children: [
      SectionLabel(label),
      Wrap(spacing: 8, runSpacing: 6, children: children),
    ],
  );
}

class _ChoiceChip extends StatelessWidget {
  const _ChoiceChip({
    required this.label,
    required this.selected,
    required this.onTap,
  });
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return Clickable(
      onClick: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
        decoration: BoxDecoration(
          color: selected ? p.accent.withValues(alpha: 0.16) : p.field,
          borderRadius: BorderRadius.circular(6),
          border: Border.all(color: selected ? p.accent : p.border),
        ),
        child: T(
          label,
          size: 12,
          weight: selected ? FontWeight.w600 : null,
          color: selected ? p.accent : p.text,
        ),
      ),
    );
  }
}

class _ShortcutRow extends StatelessWidget {
  const _ShortcutRow({required this.keys, required this.desc});
  final String keys;
  final String desc;

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    return Row(
      spacing: 10,
      children: [
        SizedBox(
          width: 72,
          child: T(keys, mono: true, size: 11.5, color: p.accent),
        ),
        Expanded(child: T(desc, size: 12, color: p.muted)),
      ],
    );
  }
}
