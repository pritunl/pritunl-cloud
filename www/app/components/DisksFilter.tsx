/// <reference path="../References.d.ts"/>
import * as React from 'react';
import * as Constants from '../Constants';
import * as DiskTypes from '../types/DiskTypes';
import SearchInput from './SearchInput';
import FilterPanel from './FilterPanel';
import FilterGroup from './FilterGroup';
import FilterField from './FilterField';
import * as OrganizationTypes from "../types/OrganizationTypes";
import * as NodeTypes from '../types/NodeTypes';

interface Props {
	filter: DiskTypes.Filter;
	onFilter: (filter: DiskTypes.Filter) => void;
	organizations: OrganizationTypes.OrganizationsRo;
	nodes: NodeTypes.NodesRo;
}

export default class DisksFilter extends React.Component<Props, {}> {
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

		let nodesSelect: JSX.Element[] = [
			<option key="key" value="any">Any</option>,
		];
		if (this.props.nodes && this.props.nodes.length) {
			for (let node of this.props.nodes) {
				nodesSelect.push(
					<option
						key={node.id}
						value={node.id}
					>{node.name}</option>,
				);
			}
		}

		let organizationField: JSX.Element;
		let nodeField: JSX.Element;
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

			nodeField = <FilterField
				label="Node"
				active={!!this.props.filter.node}
			>
				<div className="bp5-select bp5-fill">
					<select
						value={this.props.filter.node || 'any'}
						onChange={(evt): void => {
							let filter = {
								...this.props.filter,
							};

							let val = evt.target.value;

							if (val === 'any') {
								delete filter.node;
							} else {
								filter.node = val;
							}

							this.props.onFilter(filter);
						}}
					>
						{nodesSelect}
					</select>
				</div>
			</FilterField>;
		}

		return <FilterPanel>
			<FilterGroup icon="bp5-icon-floppy-disk" title="Disk">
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
				<FilterField
					label="Instance ID"
					active={!!this.props.filter.instance}
				>
					<SearchInput
						value={this.props.filter.instance}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.instance = val;
							} else {
								delete filter.instance;
							}

							this.props.onFilter(filter);
						}}
					/>
				</FilterField>
				{organizationField}
				{nodeField}
			</FilterGroup>
		</FilterPanel>;
	}
}
