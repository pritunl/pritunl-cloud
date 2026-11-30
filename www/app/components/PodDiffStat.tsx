/// <reference path="../References.d.ts"/>
import * as React from 'react';
import * as Theme from '../Theme';
import * as PodTypes from '../types/PodTypes';

interface Props {
	stat: PodTypes.DiffStat;
}

const blockCount = 5;
const minusSign = String.fromCharCode(0x2212);

const css = {
	stat: {
		alignItems: 'baseline',
		flex: 'none',
		marginLeft: 'auto',
		paddingLeft: '10px',
	} as React.CSSProperties,
	count: {
		minWidth: '26px',
		marginLeft: '4px',
		textAlign: 'right',
		whiteSpace: 'nowrap',
		fontFamily: Theme.monospaceFont,
		fontWeight: Theme.monospaceWeight,
		fontSize: '12px',
	} as React.CSSProperties,
	blocks: {
		alignItems: 'center',
		marginLeft: '6px',
	} as React.CSSProperties,
	block: {
		width: '8px',
		height: '8px',
		marginLeft: '2px',
		borderRadius: '1px',
		backgroundColor: 'currentColor',
	} as React.CSSProperties,
	blockNone: {
		width: '8px',
		height: '8px',
		marginLeft: '2px',
		borderRadius: '1px',
		backgroundColor: 'rgba(138, 155, 168, 0.3)',
	} as React.CSSProperties,
};

export default class PodDiffStat extends React.Component<Props, {}> {
	render(): JSX.Element {
		let stat = this.props.stat;
		let additions = (stat && stat.additions) || 0;
		let deletions = (stat && stat.deletions) || 0;
		let total = additions + deletions;

		let addBlocks = additions;
		let delBlocks = deletions;
		if (total > blockCount) {
			addBlocks = Math.round(additions / total * blockCount);
			addBlocks = Math.max(addBlocks, additions ? 1 : 0);
			addBlocks = Math.min(addBlocks,
				deletions ? blockCount - 1 : blockCount);
			delBlocks = blockCount - addBlocks;
		}

		let blocks: JSX.Element[] = [];
		for (let i = 0; i < blockCount; i++) {
			if (i < addBlocks) {
				blocks.push(<span
					key={i}
					className="bp5-text-intent-success"
					style={css.block}
				/>);
			} else if (i < addBlocks + delBlocks) {
				blocks.push(<span
					key={i}
					className="bp5-text-intent-danger"
					style={css.block}
				/>);
			} else {
				blocks.push(<span key={i} style={css.blockNone}/>);
			}
		}

		let counts: JSX.Element;
		if (stat) {
			counts = <React.Fragment>
				<span
					className="bp5-text-intent-success"
					style={css.count}
				>+{additions}</span>
				<span
					className="bp5-text-intent-danger"
					style={css.count}
				>{minusSign}{deletions}</span>
			</React.Fragment>;
		}

		return <div className="layout horizontal" style={css.stat}>
			{counts}
			<div className="layout horizontal" style={css.blocks}>
				{blocks}
			</div>
		</div>;
	}
}
