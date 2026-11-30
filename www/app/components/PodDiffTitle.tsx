/// <reference path="../References.d.ts"/>
import * as React from 'react';
import * as Theme from '../Theme';
import * as PodTypes from '../types/PodTypes';
import PodDiffStat from './PodDiffStat';

interface Props {
	kind?: string;
	name: string;
	tag?: React.ReactNode;
	tagClass?: string;
	stat: PodTypes.DiffStat;
}

const css = {
	icon: {
		flex: 'none',
		marginRight: '7px',
	} as React.CSSProperties,
	name: {
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontFamily: Theme.monospaceFont,
		fontWeight: Theme.monospaceWeight,
		fontSize: '13px',
	} as React.CSSProperties,
	tag: {
		flex: 'none',
		marginLeft: '8px',
	} as React.CSSProperties,
};

export default class PodDiffTitle extends React.Component<Props, {}> {
	render(): JSX.Element {
		let iconClass = "bp5-icon-standard bp5-text-muted bp5-icon-server";
		if (this.props.kind === "image") {
			iconClass = "bp5-icon-standard bp5-text-muted bp5-icon-compressed";
		}

		let tag: JSX.Element;
		if (this.props.tag) {
			let tagClass = "bp5-tag bp5-minimal";
			if (this.props.tagClass) {
				tagClass += " " + this.props.tagClass;
			}

			tag = <span className={tagClass} style={css.tag}>
				{this.props.tag}
			</span>;
		}

		return <React.Fragment>
			<span className={iconClass} style={css.icon}/>
			<span style={css.name}>{this.props.name}</span>
			{tag}
			<PodDiffStat stat={this.props.stat}/>
		</React.Fragment>;
	}
}
