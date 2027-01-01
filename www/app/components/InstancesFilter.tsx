/// <reference path="../References.d.ts"/>
import * as React from 'react';
import * as Constants from '../Constants';
import * as InstanceTypes from '../types/InstanceTypes';
import SearchInput from './SearchInput';
import FilterPanel from './FilterPanel';
import FilterGroup from './FilterGroup';
import FilterField from './FilterField';
import * as OrganizationTypes from "../types/OrganizationTypes";
import * as NodeTypes from '../types/NodeTypes';
import * as VpcTypes from '../types/VpcTypes';
import * as ZoneTypes from '../types/ZoneTypes';

interface Props {
	filter: InstanceTypes.Filter;
	onFilter: (filter: InstanceTypes.Filter) => void;
	organizations: OrganizationTypes.OrganizationsRo;
	nodes: NodeTypes.NodesRo;
	zones: ZoneTypes.ZonesRo;
	vpcs: VpcTypes.VpcsRo;
}

export default class InstancesFilter extends React.Component<Props, {}> {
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

		let zonesSelect: JSX.Element[] = [
			<option key="key" value="any">Any</option>,
		];
		if (this.props.zones && this.props.zones.length) {
			for (let zone of this.props.zones) {
				zonesSelect.push(
					<option
						key={zone.id}
						value={zone.id}
					>{zone.name}</option>,
				);
			}
		}

		let vpcsSelect: JSX.Element[] = [
			<option key="key" value="any">Any</option>,
		];
		if (this.props.vpcs && this.props.vpcs.length) {
			for (let vpc of this.props.vpcs) {
				vpcsSelect.push(
					<option
						key={vpc.id}
						value={vpc.id}
					>{vpc.name}</option>,
				);
			}
		}

		let subnetsSelect: JSX.Element[] = [
			<option key="key" value="any">{
				this.props.filter.vpc ? 'Any' : 'Select a VPC'
			}</option>,
		];
		if (this.props.vpcs && this.props.vpcs.length) {
			for (let vpc of this.props.vpcs) {
				if (vpc.id === this.props.filter.vpc) {
					for (let sub of (vpc.subnets || [])) {
						subnetsSelect.push(
							<option
								key={sub.id}
								value={sub.id}
							>{sub.name + ' - ' + sub.network}</option>,
						);
					}
				}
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
			<FilterGroup icon="bp5-icon-dashboard" title="Instance" columns={3}>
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
			<FilterGroup icon="bp5-icon-layers" title="Placement" columns={3}>
				<FilterField label="Node" active={!!this.props.filter.node}>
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
				</FilterField>
				<FilterField label="Zone" active={!!this.props.filter.zone}>
					<div className="bp5-select bp5-fill">
						<select
							value={this.props.filter.zone || 'any'}
							onChange={(evt): void => {
								let filter = {
									...this.props.filter,
								};

								let val = evt.target.value;

								if (val === 'any') {
									delete filter.zone;
								} else {
									filter.zone = val;
								}

								this.props.onFilter(filter);
							}}
						>
							{zonesSelect}
						</select>
					</div>
				</FilterField>
				{organizationField}
			</FilterGroup>
			<FilterGroup icon="bp5-icon-ip-address" title="Network" columns={3}>
				<FilterField label="Role" active={!!this.props.filter.role}>
					<SearchInput
						value={this.props.filter.role}
						dynamic={true}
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
					label="IP Address"
					active={!!this.props.filter.address}
				>
					<SearchInput
						value={this.props.filter.address}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.address = val;
							} else {
								delete filter.address;
							}

							this.props.onFilter(filter);
						}}
					/>
				</FilterField>
				<FilterField
					label="Namespace"
					active={!!this.props.filter.network_namespace}
				>
					<SearchInput
						value={this.props.filter.network_namespace}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.network_namespace = val;
							} else {
								delete filter.network_namespace;
							}

							this.props.onFilter(filter);
						}}
					/>
				</FilterField>
			</FilterGroup>
			<FilterGroup icon="bp5-icon-layout-auto" title="VPC" columns={3}>
				<FilterField label="VPC" active={!!this.props.filter.vpc}>
					<div className="bp5-select bp5-fill">
						<select
							value={this.props.filter.vpc || 'any'}
							onChange={(evt): void => {
								let filter = {
									...this.props.filter,
								};

								let val = evt.target.value;

								if (val === 'any') {
									delete filter.vpc;
									delete filter.subnet;
								} else {
									if (filter.vpc !== val) {
										filter.vpc = val;
										delete filter.subnet;
									}
								}

								this.props.onFilter(filter);
							}}
						>
							{vpcsSelect}
						</select>
					</div>
				</FilterField>
				<FilterField
					label="Subnet"
					active={!!this.props.filter.subnet}
					span={2}
				>
					<div className="bp5-select bp5-fill">
						<select
							disabled={!this.props.filter.vpc}
							value={this.props.filter.subnet || 'any'}
							onChange={(evt): void => {
								let filter = {
									...this.props.filter,
								};

								let val = evt.target.value;

								if (val === 'any') {
									delete filter.subnet;
								} else {
									filter.subnet = val;
								}

								this.props.onFilter(filter);
							}}
						>
							{subnetsSelect}
						</select>
					</div>
				</FilterField>
			</FilterGroup>
		</FilterPanel>;
	}
}
