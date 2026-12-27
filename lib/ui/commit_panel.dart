import 'package:material_ui/material_ui.dart' hide Chip;
import 'package:sologit/components/buttons.dart';
import 'package:sologit/components/field.dart';
import 'package:sologit/components/text.dart';
import 'package:sologit/theme/icons.dart';
import 'package:sologit/theme/theme.dart';

/// Pinned commit / amend composer anchored below the diff viewer.
class CommitPanel extends StatefulWidget {
  const CommitPanel({
    super.key,
    required this.stagedCount,
    required this.mutating,
    required this.error,
    required this.onCommit,
    this.onUndoLastCommit,
  });

  final int stagedCount;
  final bool mutating;
  final String? error;
  final Future<bool> Function({
    required String subject,
    required String body,
    required bool amend,
  })
  onCommit;
  final VoidCallback? onUndoLastCommit;

  @override
  State<CommitPanel> createState() => _CommitPanelState();
}

class _CommitPanelState extends State<CommitPanel> {
  String _subject = '';
  final TextEditingController _bodyCtl = TextEditingController();
  bool _amend = false;

  @override
  void dispose() {
    _bodyCtl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final ok = await widget.onCommit(
      subject: _subject,
      body: _bodyCtl.text,
      amend: _amend,
    );
    if (ok && mounted) {
      setState(() {
        _subject = '';
        _bodyCtl.clear();
        _amend = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = context.pal;
    final canCommit =
        !widget.mutating &&
        _subject.trim().isNotEmpty &&
        (widget.stagedCount > 0 || _amend);

    return Container(
      color: p.panel,
      padding: const EdgeInsets.all(10),
      foregroundDecoration: BoxDecoration(
        border: Border(top: BorderSide(color: p.border, width: 1)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: 8,
        children: [
          if (widget.error != null)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: p.err.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(5),
                border: Border.all(color: p.err.withValues(alpha: 0.4)),
              ),
              child: Row(
                spacing: 6,
                children: [
                  Ico(Ic.error, tint: p.err, size: 14),
                  Expanded(
                    child: T(
                      widget.error!,
                      color: p.err,
                      size: 11.5,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
            ),
          Field(
            value: _subject,
            onChange: (v) => setState(() => _subject = v),
            placeholder: 'Commit summary (required)',
            onEnter: canCommit ? _submit : null,
          ),
          Container(
            height: 54,
            decoration: BoxDecoration(
              color: p.field,
              borderRadius: BorderRadius.circular(5),
            ),
            foregroundDecoration: BoxDecoration(
              borderRadius: BorderRadius.circular(5),
              border: Border.all(color: p.border, width: 1),
            ),
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
            child: TextField(
              controller: _bodyCtl,
              maxLines: null,
              style: TextStyle(color: p.text, fontSize: 12.5),
              cursorColor: p.accent,
              decoration: InputDecoration(
                isCollapsed: true,
                border: InputBorder.none,
                hintText: 'Extended description (optional)',
                hintStyle: TextStyle(
                  color: p.muted.withValues(alpha: 0.7),
                  fontSize: 12.5,
                ),
              ),
            ),
          ),
          Row(
            children: [
              LabeledCheck(
                label: 'Amend HEAD',
                checked: _amend,
                onChange: (v) => setState(() => _amend = v),
              ),
              const Spacer(),
              if (widget.onUndoLastCommit != null)
                Btn(
                  label: 'Undo',
                  enabled: !widget.mutating,
                  onClick: widget.onUndoLastCommit!,
                ),
            ],
          ),
          Row(
            spacing: 8,
            children: [
              Expanded(
                child: T(
                  widget.stagedCount == 0 && !_amend
                      ? 'Stage files to commit'
                      : '${widget.stagedCount} staged',
                  size: 11.5,
                  color: p.muted,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              Btn(
                label: _amend ? 'Amend' : 'Commit',
                icon: Ic.commit,
                primary: true,
                enabled: canCommit,
                onClick: _submit,
              ),
            ],
          ),
        ],
      ),
    );
  }
}
