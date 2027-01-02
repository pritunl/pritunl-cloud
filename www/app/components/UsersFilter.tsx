/// <reference path="../References.d.ts"/>
import * as React from 'react';
import * as UserTypes from '../types/UserTypes';
import SearchInput from './SearchInput';
import FilterPanel from './FilterPanel';
import FilterGroup from './FilterGroup';
import FilterField from './FilterField';
import FilterSwitch from './FilterSwitch';

interface Props {
	filter: UserTypes.Filter;
	onFilter: (filter: UserTypes.Filter) => void;
}

export default class UsersFilter extends React.Component<Props, {}> {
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
			<FilterGroup icon="bp5-icon-people" title="User">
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
				<FilterField label="Username" active={!!this.props.filter.username}>
					<SearchInput
						value={this.props.filter.username}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.username = val;
							} else {
								delete filter.username;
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
			</FilterGroup>
			<FilterGroup icon="bp5-icon-id-number" title="Account">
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
							<option value="any">Any</option>
							<option value="local">Local</option>
							<option value="azure">Azure</option>
							<option value="google">Google</option>
							<option value="onelogin">OneLogin</option>
							<option value="okta">Okta</option>
							<option value="api">API</option>
						</select>
					</div>
				</FilterField>
				<FilterSwitch
					label="Administrator"
					checked={this.props.filter.administrator}
					onToggle={(): void => {
						let filter = {
							...this.props.filter,
						};

						if (filter.administrator === undefined) {
							filter.administrator = true;
						} else if (filter.administrator === true) {
							filter.administrator = false;
						} else {
							delete filter.administrator;
						}

						this.props.onFilter(filter);
					}}
				/>
				<FilterSwitch
					label="Disabled"
					checked={this.props.filter.disabled}
					onToggle={(): void => {
						let filter = {
							...this.props.filter,
						};

						if (filter.disabled === undefined) {
							filter.disabled = true;
						} else if (filter.disabled === true) {
							filter.disabled = false;
						} else {
							delete filter.disabled;
						}

						this.props.onFilter(filter);
					}}
				/>
			</FilterGroup>
		</FilterPanel>;
	}
}
