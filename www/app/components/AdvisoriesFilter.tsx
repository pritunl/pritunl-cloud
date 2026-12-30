/// <reference path="../References.d.ts"/>
import * as React from 'react';
import * as Constants from '../Constants';
import * as AdvisoryTypes from '../types/AdvisoryTypes';
import SearchInput from './SearchInput';
import FilterPanel from './FilterPanel';
import FilterGroup from './FilterGroup';
import FilterField from './FilterField';
import * as OrganizationTypes from "../types/OrganizationTypes";

interface Props {
	filter: AdvisoryTypes.Filter;
	onFilter: (filter: AdvisoryTypes.Filter) => void;
	organizations: OrganizationTypes.OrganizationsRo;
}

const css = {
	check: {
		margin: '7px 0 5px 0',
	} as React.CSSProperties,
};

export default class AdvisoriesFilter extends React.Component<Props, {}> {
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
			<FilterGroup icon="bp5-icon-warning-sign" title="Advisory">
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
				<FilterField
					label="Reference"
					active={!!this.props.filter.reference}
				>
					<SearchInput
						value={this.props.filter.reference}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.reference = val;
							} else {
								delete filter.reference;
							}

							this.props.onFilter(filter);
						}}
					/>
				</FilterField>
				<FilterField label="CVE" active={!!this.props.filter.cve}>
					<SearchInput
						value={this.props.filter.cve}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.cve = val;
							} else {
								delete filter.cve;
							}

							this.props.onFilter(filter);
						}}
					/>
				</FilterField>
			</FilterGroup>
			<FilterGroup icon="bp5-icon-properties" title="Properties">
				<FilterField label="Severity" active={!!this.props.filter.severity}>
					<div className="bp5-select bp5-fill">
						<select
							value={this.props.filter.severity || 'any'}
							onChange={(evt): void => {
								let filter = {
									...this.props.filter,
								};

								let val = evt.target.value;

								if (val === 'any') {
									delete filter.severity;
								} else {
									filter.severity = val;
								}

								this.props.onFilter(filter);
							}}
						>
							<option key="any" value="any">Any</option>
							<option key="critical" value="critical">Critical</option>
							<option key="important" value="important">Important</option>
							<option key="moderate" value="moderate">Moderate</option>
							<option key="low" value="low">Low</option>
							<option key="none" value="none">None</option>
						</select>
					</div>
				</FilterField>
				<FilterField label="Type" active={!!this.props.filter.type}>
					<div className="bp5-select bp5-fill">
						<select
							value={this.props.filter.type || 'any'}
							onChange={(evt): void => {
								let filter = {
									...this.props.filter,
								};

								let val = evt.target.value;

								if (val === 'any') {
									delete filter.type;
								} else {
									filter.type = val;
								}

								this.props.onFilter(filter);
							}}
						>
							<option key="any" value="any">Any</option>
							<option key="rhel" value="rhel">Red Hat</option>
							<option key="freebsd" value="freebsd">FreeBSD</option>
						</select>
					</div>
				</FilterField>
				{organizationField}
				<FilterField
					label="Dismissed"
					active={!!this.props.filter.dismissed}
					control={true}
				>
					<label className="bp5-control bp5-checkbox" style={css.check}>
						<input
							type="checkbox"
							checked={!!this.props.filter.dismissed}
							onChange={(evt): void => {
								let filter = {
									...this.props.filter,
								};

								if (evt.target.checked) {
									filter.dismissed = true;
								} else {
									delete filter.dismissed;
								}

								this.props.onFilter(filter);
							}}
						/>
						<span className="bp5-control-indicator"/>
						Show
					</label>
				</FilterField>
			</FilterGroup>
		</FilterPanel>;
	}
}
