/// <reference path="../References.d.ts"/>
import * as React from 'react';
import * as LogTypes from '../types/LogTypes';
import SearchInput from './SearchInput';
import FilterPanel from './FilterPanel';
import FilterGroup from './FilterGroup';
import FilterField from './FilterField';

interface Props {
	filter: LogTypes.Filter;
	onFilter: (filter: LogTypes.Filter) => void;
}

export default class LogsFilter extends React.Component<Props, {}> {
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
			<FilterGroup icon="bp5-icon-history" title="Log">
				<FilterField
					label="Message"
					active={!!this.props.filter.message}
					span={2}
				>
					<SearchInput
						value={this.props.filter.message}
						onChange={(val: string): void => {
							let filter = {
								...this.props.filter,
							};

							if (val) {
								filter.message = val;
							} else {
								delete filter.message;
							}

							this.props.onFilter(filter);
						}}
					/>
				</FilterField>
				<FilterField label="Level" active={!!this.props.filter.level}>
					<div className="bp5-select bp5-fill">
						<select
							value={this.props.filter.level || 'any'}
							onChange={(evt): void => {
								let filter = {
									...this.props.filter,
								};

								let val = evt.target.value;

								if (val === 'any') {
									delete filter.level;
								} else {
									filter.level = val;
								}

								this.props.onFilter(filter);
							}}
						>
							<option value="any">Any</option>
							<option value="debug">Debug</option>
							<option value="info">Info</option>
							<option value="warning">Warning</option>
							<option value="error">Error</option>
							<option value="fatal">Fatal</option>
							<option value="panic">Panic</option>
						</select>
					</div>
				</FilterField>
			</FilterGroup>
		</FilterPanel>;
	}
}
