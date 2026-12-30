/// <reference path="../References.d.ts"/>
import * as React from 'react';
import * as AlertTypes from '../types/AlertTypes';
import SearchInput from './SearchInput';
import FilterPanel from './FilterPanel';
import FilterGroup from './FilterGroup';
import FilterField from './FilterField';
import * as AuthorityTypes from "../types/AuthorityTypes";

interface Props {
	filter: AlertTypes.Filter;
	onFilter: (filter: AlertTypes.Filter) => void;
	authorities: AuthorityTypes.AuthoritiesRo;
}

export default class AlertsFilter extends React.Component<Props, {}> {
	constructor(props: any, context: any) {
		super(props, context);
		this.state = {
			menu: false,
		};
	}

	render(): JSX.Element {
		if (this.props.filter === null) {
			return <div/>;
		}

		return <FilterPanel>
			<FilterGroup icon="bp5-icon-notifications" title="Alert">
				<FilterField label="ID" active={!!this.props.filter.id}>
					<SearchInput
						value={this.props.filter.id}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.id = val;
							} else {
								delete filter.id;
							}

							this.props.onFilter(filter);
						}}
					/>
				</FilterField>
				<FilterField label="Name" active={!!this.props.filter.name}>
					<SearchInput
						value={this.props.filter.name}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.name = val;
							} else {
								delete filter.name;
							}

							this.props.onFilter(filter);
						}}
					/>
				</FilterField>
				<FilterField label="Role" active={!!this.props.filter.role}>
					<SearchInput
						value={this.props.filter.role}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.role = val;
							} else {
								delete filter.role;
							}

							this.props.onFilter(filter);
						}}
					/>
				</FilterField>
				<FilterField label="Comment" active={!!this.props.filter.comment}>
					<SearchInput
						value={this.props.filter.comment}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.comment = val;
							} else {
								delete filter.comment;
							}

							this.props.onFilter(filter);
						}}
					/>
				</FilterField>
			</FilterGroup>
		</FilterPanel>;
	}
}
