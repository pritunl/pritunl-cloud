/// <reference path="../References.d.ts"/>
import * as React from 'react';
import * as Constants from '../Constants';
import * as AuthorityTypes from '../types/AuthorityTypes';
import SearchInput from './SearchInput';
import FilterPanel from './FilterPanel';
import FilterGroup from './FilterGroup';
import FilterField from './FilterField';
import * as OrganizationTypes from "../types/OrganizationTypes";

interface Props {
	filter: AuthorityTypes.Filter;
	onFilter: (filter: AuthorityTypes.Filter) => void;
	organizations: OrganizationTypes.OrganizationsRo;
}

export default class AuthoritiesFilter extends React.Component<Props, {}> {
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

		let organizationsSelect: JSX.Element[] = [
			<option key="key" value="any">Any</option>,
		];
		if (this.props.organizations && this.props.organizations.length) {
			for (let organization of this.props.organizations) {
				organizationsSelect.push(
					<option
						key={organization.id}
						value={organization.id}
					>{organization.name}</option>,
				);
			}
		}

		let organizationField: JSX.Element;
		if (!Constants.user) {
			organizationField = <FilterField
				label="Organization"
				active={!!this.props.filter.organization}
			>
				<div className="bp5-select bp5-fill">
					<select
						value={this.props.filter.organization || 'any'}
						onChange={(evt): void => {
							let filter = {
								...this.props.filter,
							};

							let val = evt.target.value;

							if (val === 'any') {
								delete filter.organization;
							} else {
								filter.organization = val;
							}

							this.props.onFilter(filter);
						}}
					>
						{organizationsSelect}
					</select>
				</div>
			</FilterField>;
		}

		return <FilterPanel>
			<FilterGroup icon="bp5-icon-office" title="Authority">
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
				<FilterField
					label="Principal"
					active={!!this.props.filter.principal}
				>
					<SearchInput
						value={this.props.filter.principal}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.principal = val;
							} else {
								delete filter.principal;
							}

							this.props.onFilter(filter);
						}}
					/>
				</FilterField>
				{organizationField}
			</FilterGroup>
		</FilterPanel>;
	}
}
