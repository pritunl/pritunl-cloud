/// <reference path="../References.d.ts"/>
import * as React from 'react';
import * as Blueprint from '@blueprintjs/core';
import * as Icons from '@blueprintjs/icons';
import * as PodTypes from '../types/PodTypes';
import PodDiff from './PodDiff';
import PodDiffStat from './PodDiffStat';
import PodDiffTitle from './PodDiffTitle';

interface Props {
	open: boolean;
	disabled: boolean;
	discard?: boolean;
	changes: PodTypes.UnitChange[];
	onClose: () => void;
	onConfirm: () => void;
}

interface Stat {
	original?: string;
	modified?: string;
	additions: number;
	deletions: number;
}

interface State {
	stats: {[id: string]: Stat};
}

const css = {
	dialog: {
		width: '90%',
		maxWidth: '740px',
		position: 'absolute',
	} as React.CSSProperties,
	scroll: {
		maxHeight: 'calc(100vh - 175px)',
		margin: '1px 1px 0 1px',
		overflowY: 'auto',
		borderBottomStyle: 'solid',
	} as React.CSSProperties,
	body: {
		margin: '30px 40px',
	} as React.CSSProperties,
	footer: {
		marginTop: '15px',
	} as React.CSSProperties,
	warning: {
		marginBottom: '12px',
	} as React.CSSProperties,
	panel: {
		padding: 0,
		boxShadow: 'none',
		borderStyle: 'solid',
	} as React.CSSProperties,
	header: {
		alignItems: 'center',
		padding: '7px 10px',
	} as React.CSSProperties,
	row: {
		alignItems: 'center',
		padding: '6px 10px',
		borderTopStyle: 'solid',
	} as React.CSSProperties,
	icon: {
		flex: 'none',
		marginRight: '7px',
	} as React.CSSProperties,
	title: {
		fontWeight: 'bold',
	} as React.CSSProperties,
	count: {
		flex: 'none',
		marginLeft: '8px',
	} as React.CSSProperties,
	diff: {
		marginTop: '12px',
	} as React.CSSProperties,
};

export default class PodSave extends React.Component<Props, State> {
	constructor(props: any, context: any) {
		super(props, context);
		this.state = {
			stats: {},
		};
	}

	onStat = (change: PodTypes.UnitChange, additions: number,
			deletions: number): void => {

		this.setState((state: State): State => {
			let stat = state.stats[change.id];
			if (stat && stat.original === change.original &&
				stat.modified === change.modified &&
				stat.additions === additions &&
				stat.deletions === deletions) {

				return null;
			}

			return {
				...state,
				stats: {
					...state.stats,
					[change.id]: {
						original: change.original,
						modified: change.modified,
						additions: additions,
						deletions: deletions,
					},
				},
			};
		});
	}

	getStat(change: PodTypes.UnitChange): Stat {
		let stat = this.state.stats[change.id];
		if (!stat || stat.original !== change.original ||
			stat.modified !== change.modified) {

			return null;
		}

		return stat;
	}

	render(): JSX.Element {
		let rows: JSX.Element[] = [];
		let diffs: JSX.Element[] = [];
		let total: Stat = {
			additions: 0,
			deletions: 0,
		};
		for (let change of (this.props.changes || [])) {
			let tagLabel = "modified";
			let tagClass = "bp5-intent-primary";
			if (change.new) {
				tagLabel = "new";
				tagClass = "bp5-intent-success";
			} else if (change.delete) {
				tagLabel = "deleted";
				tagClass = "bp5-intent-danger";
			}

			let stat = this.getStat(change);
			if (stat && total) {
				total.additions += stat.additions;
				total.deletions += stat.deletions;
			} else {
				total = null;
			}

			rows.push(<div
				key={change.id}
				className="layout horizontal bp5-border"
				style={css.row}
			>
				<PodDiffTitle
					kind={change.kind}
					name={change.name}
					tag={tagLabel}
					tagClass={tagClass}
					stat={stat}
				/>
			</div>);

			diffs.push(<div key={change.id} style={css.diff}>
				<PodDiff
					kind={change.kind}
					name={change.name}
					tag={tagLabel}
					tagClass={tagClass}
					original={change.original}
					modified={change.modified}
					onStat={(additions: number, deletions: number): void => {
						this.onStat(change, additions, deletions);
					}}
				/>
			</div>);
		}

		let title = "Save Pod Changes";
		let emptyLabel = "No unit changes to save";
		let confirmLabel = "Save";
		let confirmClass = "bp5-button bp5-intent-success bp5-icon-tick";
		let confirmDisabled = this.props.disabled || !rows.length;
		let warning: JSX.Element;
		if (this.props.discard) {
			title = "Discard Pod Changes";
			emptyLabel = "No unit changes to discard";
			confirmLabel = "Discard Changes";
			confirmClass = "bp5-button bp5-intent-danger bp5-icon-cross";
			confirmDisabled = this.props.disabled;
			warning = <Blueprint.Callout
				intent="danger"
				title="These changes will be discarded"
				icon={<Icons.WarningSign/>}
				style={css.warning}
			>
				All unsaved changes to this pod will be permanently lost.
				Modified units return to their last saved version, new units
				are removed and deleted units are restored.
			</Blueprint.Callout>;
		}

		let body: JSX.Element;
		if (rows.length) {
			body = <div className="bp5-dialog-body" style={css.body}>
				{warning}
				<div className="bp5-card bp5-border" style={css.panel}>
					<div
						className="layout horizontal bp5-card-header"
						style={css.header}
					>
						<span
							className="bp5-icon-standard bp5-text-muted bp5-icon-changes"
							style={css.icon}
						/>
						<span style={css.title}>Changed Units</span>
						<span
							className="bp5-tag bp5-minimal bp5-round"
							style={css.count}
						>{rows.length}</span>
						<PodDiffStat stat={total}/>
					</div>
					{rows}
				</div>
				{diffs}
			</div>;
		} else {
			body = <div className="bp5-dialog-body" style={css.body}>
				{warning}
				<Blueprint.Callout
					intent="primary"
				>{emptyLabel}</Blueprint.Callout>
			</div>;
		}

		return <Blueprint.Dialog
			title={title}
			style={css.dialog}
			isOpen={this.props.open}
			usePortal={true}
			portalContainer={document.body}
			onClose={this.props.onClose}
		>
			<div className="bp5-border" style={css.scroll}>
				{body}
			</div>
			<div className="bp5-dialog-footer" style={css.footer}>
				<div className="bp5-dialog-footer-actions">
					<button
						className="bp5-button"
						type="button"
						onClick={this.props.onClose}
					>Cancel</button>
					<button
						className={confirmClass}
						type="button"
						disabled={confirmDisabled}
						onClick={this.props.onConfirm}
					>{confirmLabel}</button>
				</div>
			</div>
		</Blueprint.Dialog>;
	}
}
